<?php
/**
 * Plugin Name: Headless Proxy Manager - Phone Authentication Addon
 * Plugin URI: https://smartwoo.store
 * Description: Phone-based authentication addon for Headless Proxy Manager. Enables phone login with password or OTP via SMS.
 * Version: 1.0.0
 * Author: Team SmartWoo.Store
 * Text Domain: headless-proxy-manager
 * Requires at least: 5.0
 * Requires PHP: 7.4
 * Requires Plugins: headless-proxy-manager
 */

if (!defined('ABSPATH')) exit;

/**
 * Phone Authentication Addon Class
 */
class HPM_Phone_Auth_Addon {
    private $text_domain = 'headless-proxy-manager';
    private $main_plugin_option_name = 'headless_proxy_manager_settings';

    public function __construct() {
        // Register REST endpoints
        add_action('rest_api_init', array($this, 'register_phone_auth_rest'), 10);
    }

    /**
     * Show admin notice if main plugin is missing
     */
    public function show_missing_main_plugin_notice() {
        echo '<div class="notice notice-error"><p><strong>Headless Proxy Manager - Phone Auth:</strong> ' . 
             esc_html__('This addon requires Headless Proxy Manager plugin to be active.', 'headless-proxy-manager') . 
             '</p></div>';
    }

    /**
     * Get SMS API token from main plugin settings
     */
    private function get_sms_api_token() {
        $options = get_option($this->main_plugin_option_name, array());
        if (!empty($options['sms_api_token'])) return $options['sms_api_token'];
        return false;
    }

    /**
     * Get WooCommerce consumer key from main plugin settings
     */
    private function get_wc_consumer_key() {
        $options = get_option($this->main_plugin_option_name, array());
        if (!empty($options['wc_consumer_key'])) return $options['wc_consumer_key'];
        return false;
    }

    /**
     * Get WooCommerce consumer secret from main plugin settings
     */
    private function get_wc_consumer_secret() {
        $options = get_option($this->main_plugin_option_name, array());
        if (!empty($options['wc_consumer_secret'])) return $options['wc_consumer_secret'];
        return false;
    }

    /**
     * Build WooCommerce API URL
     */
    private function build_wc_url($endpoint) {
        $options = get_option($this->main_plugin_option_name, array());
        $base_url = !empty($options['store_base_url']) ? $options['store_base_url'] : home_url();
        $base_url = rtrim($base_url, '/');
        $endpoint = ltrim($endpoint, '/');
        return $base_url . '/wp-json/wc/v3/' . $endpoint;
    }

    /**
     * Get basic auth header for WooCommerce API
     */
    private function get_basic_auth_header($ck, $cs) {
        return 'Basic ' . base64_encode($ck . ':' . $cs);
    }

    /**
     * Register phone-based authentication REST endpoints
     */
    public function register_phone_auth_rest() {
        // Double check that main plugin function exists
        if (!function_exists('hpm_get_api_namespace')) {
            return;
        }
        
        $ns = hpm_get_api_namespace();
        
        if (empty($ns)) {
            $ns = 'headless-proxy/v1'; // Fallback namespace
        }
        
        // Phone login with password
        register_rest_route($ns, '/auth/phone-login', array(
            'methods' => 'POST',
            'permission_callback' => '__return_true',
            'callback' => array($this, 'handle_phone_login'),
        ));
        
        // Send OTP to phone
        register_rest_route($ns, '/auth/send-otp', array(
            'methods' => 'POST',
            'permission_callback' => '__return_true',
            'callback' => array($this, 'handle_send_otp'),
        ));
        
        // Verify OTP and login
        register_rest_route($ns, '/auth/verify-otp', array(
            'methods' => 'POST',
            'permission_callback' => '__return_true',
            'callback' => array($this, 'handle_verify_otp'),
        ));
        
        // Phone signup
        register_rest_route($ns, '/auth/phone-signup', array(
            'methods' => 'POST',
            'permission_callback' => '__return_true',
            'callback' => array($this, 'handle_phone_signup'),
        ));
        
        // Check if phone number is registered
        register_rest_route($ns, '/auth/check-phone', array(
            'methods' => 'POST',
            'permission_callback' => '__return_true',
            'callback' => array($this, 'handle_check_phone'),
        ));
    }

    /**
     * Normalize phone number to +8801XXXXXXXXX format (for API/internal use)
     */
    private function normalize_phone($phone) {
        if (empty($phone)) return null;
        $p = trim($phone);
        $p = preg_replace('/\s+/', '', $p);
        $p = preg_replace('/[^+\d]/', '', $p);
        
        // Remove leading 0 if present after country code patterns
        if (strpos($p, '+8800') === 0) $p = '+880' . substr($p, 5);
        if (strpos($p, '8800') === 0) $p = '880' . substr($p, 4);
        
        if (strpos($p, '+8801') === 0 && strlen($p) === 14) return $p; // +8801 + 9 digits
        if (strpos($p, '8801') === 0 && strlen($p) === 13) return '+' . $p;
        if (strpos($p, '01') === 0 && strlen($p) === 11) return '+880' . substr($p, 1);
        
        return null;
    }

    /**
     * Convert phone to 11-digit format (01XXXXXXXXX) for storage
     */
    private function phone_to_11_digits($phone) {
        if (empty($phone)) return null;
        $normalized = $this->normalize_phone($phone);
        if (!$normalized) return null;
        
        // Convert +8801XXXXXXXXX to 01XXXXXXXXX
        if (strpos($normalized, '+8801') === 0) {
            return '0' . substr($normalized, 4);
        }
        
        // If already 11 digits starting with 01, return as is
        if (strpos($phone, '01') === 0 && strlen($phone) === 11) {
            return $phone;
        }
        
        return null;
    }

    /**
     * Find WordPress user by phone number (from WooCommerce customer billing phone)
     * Checks both 11-digit format and normalized format for backward compatibility
     */
    private function find_user_by_phone($phone) {
        $phone_11 = $this->phone_to_11_digits($phone);
        $normalized = $this->normalize_phone($phone);
        
        if (!$phone_11 && !$normalized) return null;
        
        // Search in WooCommerce customer meta for billing phone (11-digit format)
        global $wpdb;
        
        // First check with 11-digit format
        if ($phone_11) {
            $users = $wpdb->get_results($wpdb->prepare(
                "SELECT DISTINCT u.ID, u.user_login, u.user_email, u.user_nicename, u.display_name, u.user_pass
                FROM {$wpdb->users} u
                INNER JOIN {$wpdb->usermeta} um ON u.ID = um.user_id
                WHERE um.meta_key = 'billing_phone' AND (um.meta_value = %s OR um.meta_value = %s)
                LIMIT 1",
                $phone_11,
                $normalized ? $normalized : $phone_11
            ));
            
            if (!empty($users)) {
                return $users[0];
            }
        }
        
        // Also check normalized format for backward compatibility
        if ($normalized) {
            $users = $wpdb->get_results($wpdb->prepare(
                "SELECT DISTINCT u.ID, u.user_login, u.user_email, u.user_nicename, u.display_name, u.user_pass
                FROM {$wpdb->users} u
                INNER JOIN {$wpdb->usermeta} um ON u.ID = um.user_id
                WHERE um.meta_key = 'billing_phone' AND um.meta_value = %s
                LIMIT 1",
                $normalized
            ));
            
            if (!empty($users)) {
                return $users[0];
            }
        }
        
        // Also check if phone matches username (for backward compatibility)
        if ($normalized) {
            $user = get_user_by('login', $normalized);
            if ($user) return $user;
        }
        
        $user = get_user_by('login', $phone);
        if ($user) return $user;
        
        return null;
    }

    /**
     * Generate JWT token for user (requires JWT Auth plugin)
     */
    private function generate_jwt_token($user_id) {
        // Check if JWT Auth plugin is active
        if (!function_exists('jwt_auth_get_token')) {
            // Fallback: generate a simple token (not secure, but works)
            $token_data = array(
                'user_id' => $user_id,
                'exp' => time() + (7 * 24 * 60 * 60), // 7 days
            );
            return base64_encode(json_encode($token_data));
        }
        
        // Use JWT Auth plugin if available
        $user = get_userdata($user_id);
        if (!$user) return null;
        
        return jwt_auth_get_token($user);
    }

    /**
     * Handle phone login with password
     */
    public function handle_phone_login($request) {
        try {
            $data = $request->get_json_params();
            $phone = sanitize_text_field($data['phone'] ?? '');
            $password = $data['password'] ?? '';
            
            if (empty($phone) || empty($password)) {
                return new WP_Error('missing_fields', 'Phone and password are required', array('status' => 400));
            }
            
            $user = $this->find_user_by_phone($phone);
            if (!$user) {
                return new WP_Error('invalid_credentials', 'Invalid phone number or password', array('status' => 401));
            }
            
            // Verify password
            if (!wp_check_password($password, $user->user_pass, $user->ID)) {
                return new WP_Error('invalid_credentials', 'Invalid phone number or password', array('status' => 401));
            }
            
            // Generate JWT token
            $token = $this->generate_jwt_token($user->ID);
            if (!$token) {
                return new WP_Error('token_error', 'Failed to generate authentication token', array('status' => 500));
            }
            
            // Get customer data from WooCommerce
            $customer_id = get_user_meta($user->ID, '_woocommerce_customer_id', true);
            if (!$customer_id) {
                // Try to find by email
                $ck = $this->get_wc_consumer_key();
                $cs = $this->get_wc_consumer_secret();
                if ($ck && $cs) {
                    $wc_url = $this->build_wc_url('/customers?email=' . urlencode($user->user_email) . '&per_page=1');
                    $response = wp_remote_get($wc_url, array(
                        'headers' => array('Authorization' => $this->get_basic_auth_header($ck, $cs)),
                        'timeout' => 10
                    ));
                    if (!is_wp_error($response)) {
                        $customers = json_decode(wp_remote_retrieve_body($response), true);
                        if (!empty($customers) && isset($customers[0]['id'])) {
                            $customer_id = $customers[0]['id'];
                        }
                    }
                }
            }
            
            return array(
                'success' => true,
                'token' => $token,
                'user' => array(
                    'id' => $user->ID,
                    'email' => $user->user_email,
                    'username' => $user->user_nicename,
                    'display_name' => $user->display_name,
                    'customer_id' => $customer_id ? intval($customer_id) : null,
                ),
            );
        } catch (Exception $e) {
            return new WP_Error('login_error', 'Login failed: ' . $e->getMessage(), array('status' => 500));
        }
    }

    /**
     * Handle sending OTP to phone
     */
    public function handle_send_otp($request) {
        try {
            $data = $request->get_json_params();
            $phone = sanitize_text_field($data['phone'] ?? '');
            
            if (empty($phone)) {
                return new WP_Error('missing_phone', 'Phone number is required', array('status' => 400));
            }
            
            $normalized = $this->normalize_phone($phone);
            if (!$normalized) {
                return new WP_Error('invalid_phone', 'Invalid phone number format', array('status' => 400));
            }
            
            // Generate 6-digit OTP
            $otp = str_pad(strval(rand(0, 999999)), 6, '0', STR_PAD_LEFT);
            
            // Store OTP in transient (expires in 10 minutes)
            $transient_key = 'hpm_otp_' . md5($normalized);
            set_transient($transient_key, $otp, 10 * MINUTE_IN_SECONDS);
            
            // Also store timestamp for rate limiting
            $rate_limit_key = 'hpm_otp_rate_' . md5($normalized);
            $last_sent = get_transient($rate_limit_key);
            if ($last_sent && (time() - $last_sent) < 60) {
                return new WP_Error('rate_limit', 'Please wait before requesting another OTP', array('status' => 429));
            }
            set_transient($rate_limit_key, time(), 60);
            
            // Send OTP via SMS
            $token = $this->get_sms_api_token();
            if (empty($token)) {
                return new WP_Error('sms_not_configured', 'SMS API token is not configured', array('status' => 500));
            }
            
            $message = sprintf(
                '[%s] Your OTP code is: %s. Valid for 10 minutes. Do not share this code.',
                get_bloginfo('name'),
                $otp
            );
            
            $form_data = array(
                'token' => $token,
                'to' => $normalized,
                'message' => $message,
            );
            
            $args = array(
                'method' => 'POST',
                'headers' => array('Content-Type' => 'application/x-www-form-urlencoded'),
                'body' => http_build_query($form_data),
                'timeout' => 30
            );
            
            $response = wp_remote_post('https://api.greenweb.com.bd/api.php', $args);
            if (is_wp_error($response)) {
                return new WP_Error('sms_error', 'Failed to send OTP: ' . $response->get_error_message(), array('status' => 500));
            }
            
            $code = wp_remote_retrieve_response_code($response);
            if ($code >= 200 && $code < 300) {
                return array(
                    'success' => true,
                    'message' => 'OTP sent successfully',
                    'phone' => $normalized, // Return normalized phone
                );
            } else {
                return new WP_Error('sms_failed', 'Failed to send OTP', array('status' => $code));
            }
        } catch (Exception $e) {
            return new WP_Error('otp_error', 'Failed to send OTP: ' . $e->getMessage(), array('status' => 500));
        }
    }

    /**
     * Handle OTP verification and login
     */
    public function handle_verify_otp($request) {
        try {
            $data = $request->get_json_params();
            $phone = sanitize_text_field($data['phone'] ?? '');
            $otp = sanitize_text_field($data['otp'] ?? '');
            
            if (empty($phone) || empty($otp)) {
                return new WP_Error('missing_fields', 'Phone and OTP are required', array('status' => 400));
            }
            
            $normalized = $this->normalize_phone($phone);
            if (!$normalized) {
                return new WP_Error('invalid_phone', 'Invalid phone number format', array('status' => 400));
            }
            
            // Verify OTP
            $transient_key = 'hpm_otp_' . md5($normalized);
            $stored_otp = get_transient($transient_key);
            
            if (!$stored_otp || $stored_otp !== $otp) {
                return new WP_Error('invalid_otp', 'Invalid or expired OTP', array('status' => 401));
            }
            
            // Delete OTP after successful verification
            delete_transient($transient_key);
            
            // Find or create user
            $user = $this->find_user_by_phone($normalized);
            if (!$user) {
                // User doesn't exist - they need to signup first
                return new WP_Error('user_not_found', 'No account found with this phone number. Please sign up first.', array('status' => 404));
            }
            
            // Generate JWT token
            $token = $this->generate_jwt_token($user->ID);
            if (!$token) {
                return new WP_Error('token_error', 'Failed to generate authentication token', array('status' => 500));
            }
            
            // Get customer data
            $customer_id = get_user_meta($user->ID, '_woocommerce_customer_id', true);
            if (!$customer_id) {
                $ck = $this->get_wc_consumer_key();
                $cs = $this->get_wc_consumer_secret();
                if ($ck && $cs) {
                    $wc_url = $this->build_wc_url('/customers?email=' . urlencode($user->user_email) . '&per_page=1');
                    $response = wp_remote_get($wc_url, array(
                        'headers' => array('Authorization' => $this->get_basic_auth_header($ck, $cs)),
                        'timeout' => 10
                    ));
                    if (!is_wp_error($response)) {
                        $customers = json_decode(wp_remote_retrieve_body($response), true);
                        if (!empty($customers) && isset($customers[0]['id'])) {
                            $customer_id = $customers[0]['id'];
                        }
                    }
                }
            }
            
            return array(
                'success' => true,
                'token' => $token,
                'user' => array(
                    'id' => $user->ID,
                    'email' => $user->user_email,
                    'username' => $user->user_nicename,
                    'display_name' => $user->display_name,
                    'customer_id' => $customer_id ? intval($customer_id) : null,
                ),
            );
        } catch (Exception $e) {
            return new WP_Error('verify_error', 'OTP verification failed: ' . $e->getMessage(), array('status' => 500));
        }
    }

    /**
     * Handle phone signup
     */
    public function handle_phone_signup($request) {
        try {
            $data = $request->get_json_params();
            $phone = sanitize_text_field($data['phone'] ?? '');
            $password = $data['password'] ?? '';
            $firstName = sanitize_text_field($data['firstName'] ?? '');
            $lastName = sanitize_text_field($data['lastName'] ?? '');
            $email = sanitize_email($data['email'] ?? '');
            
            if (empty($phone) || empty($password)) {
                return new WP_Error('missing_fields', 'Phone and password are required', array('status' => 400));
            }
            
            $normalized = $this->normalize_phone($phone);
            if (!$normalized) {
                return new WP_Error('invalid_phone', 'Invalid phone number format', array('status' => 400));
            }
            
            // Check if user already exists
            $existing_user = $this->find_user_by_phone($normalized);
            if ($existing_user) {
                return new WP_Error('user_exists', 'An account with this phone number already exists', array('status' => 409));
            }
            
            // Generate username from first name
            $base_username = '';
            if (!empty($firstName)) {
                // Sanitize first name for username (lowercase, alphanumeric + underscore)
                $base_username = strtolower(sanitize_user($firstName, true));
                $base_username = preg_replace('/[^a-z0-9_]/', '', $base_username);
            }
            
            // Fallback to phone-based username if first name is empty or invalid
            if (empty($base_username)) {
                $phone_11 = $this->phone_to_11_digits($phone);
                $base_username = 'user_' . ($phone_11 ? substr($phone_11, -8) : substr($normalized, -8));
            }
            
            // Use provided email or auto-generate
            if (empty($email) || !is_email($email)) {
                $phone_11 = $this->phone_to_11_digits($phone);
                $email = ($phone_11 ? $phone_11 : $normalized) . '@phone.local'; // Auto-generated email
            }
            
            // Check if username exists, append number if needed
            $original_username = $base_username;
            $username = $base_username;
            $counter = 1;
            while (username_exists($username)) {
                $username = $original_username . $counter;
                $counter++;
            }
            
            $user_id = wp_create_user($username, $password, $email);
            if (is_wp_error($user_id)) {
                return new WP_Error('signup_error', 'Failed to create account: ' . $user_id->get_error_message(), array('status' => 500));
            }
            
            // Set user role to customer
            $user = new WP_User($user_id);
            $user->set_role('customer');
            
            // Store phone as 11-digit format (01XXXXXXXXX)
            $phone_11 = $this->phone_to_11_digits($phone);
            $phone_to_store = $phone_11 ? $phone_11 : $phone; // Fallback to original if conversion fails
            
            // Update user meta
            update_user_meta($user_id, 'billing_phone', $phone_to_store);
            update_user_meta($user_id, 'first_name', $firstName);
            update_user_meta($user_id, 'last_name', $lastName);
            
            // Create WooCommerce customer
            $ck = $this->get_wc_consumer_key();
            $cs = $this->get_wc_consumer_secret();
            if ($ck && $cs) {
                $wc_url = $this->build_wc_url('/customers');
                $customer_data = array(
                    'email' => $email,
                    'username' => $username,
                    'first_name' => $firstName,
                    'last_name' => $lastName,
                    'billing' => array(
                        'phone' => $phone_to_store,
                        'first_name' => $firstName,
                        'last_name' => $lastName,
                    ),
                );
                
                $response = wp_remote_post($wc_url, array(
                    'headers' => array(
                        'Authorization' => $this->get_basic_auth_header($ck, $cs),
                        'Content-Type' => 'application/json',
                    ),
                    'body' => json_encode($customer_data),
                    'timeout' => 10
                ));
                
                if (!is_wp_error($response)) {
                    $customer = json_decode(wp_remote_retrieve_body($response), true);
                    if (!empty($customer['id'])) {
                        update_user_meta($user_id, '_woocommerce_customer_id', $customer['id']);
                    }
                }
            }
            
            // Generate JWT token
            $token = $this->generate_jwt_token($user_id);
            if (!$token) {
                return new WP_Error('token_error', 'Failed to generate authentication token', array('status' => 500));
            }
            
            $user = get_userdata($user_id);
            $customer_id = get_user_meta($user_id, '_woocommerce_customer_id', true);
            
            return array(
                'success' => true,
                'token' => $token,
                'user' => array(
                    'id' => $user_id,
                    'email' => $user->user_email,
                    'username' => $user->user_nicename,
                    'display_name' => $user->display_name,
                    'customer_id' => $customer_id ? intval($customer_id) : null,
                ),
            );
        } catch (Exception $e) {
            return new WP_Error('signup_error', 'Signup failed: ' . $e->getMessage(), array('status' => 500));
        }
    }

    /**
     * Check if phone number is already registered
     */
    public function handle_check_phone($request) {
        try {
            $data = $request->get_json_params();
            $phone = sanitize_text_field($data['phone'] ?? '');
            
            if (empty($phone)) {
                return new WP_Error('missing_phone', 'Phone number is required', array('status' => 400));
            }
            
            // Accept both 11-digit format and normalized format
            $phone_11 = $this->phone_to_11_digits($phone);
            $normalized = $this->normalize_phone($phone);
            
            if (!$phone_11 && !$normalized) {
                return new WP_Error('invalid_phone', 'Invalid phone number format', array('status' => 400));
            }
            
            // Check if user exists
            $user = $this->find_user_by_phone($phone);
            
            return array(
                'success' => true,
                'exists' => !empty($user),
                'phone' => $phone_11 ? $phone_11 : ($normalized ? $normalized : $phone),
            );
        } catch (Exception $e) {
            return new WP_Error('check_error', 'Failed to check phone: ' . $e->getMessage(), array('status' => 500));
        }
    }
}

// Initialize the addon - check on plugins_loaded hook
add_action('plugins_loaded', function() {
    // Check if main plugin is active
    if (!function_exists('hpm_get_api_namespace')) {
        // Show admin notice
        add_action('admin_notices', function() {
            if (current_user_can('manage_options')) {
                echo '<div class="notice notice-error"><p><strong>Headless Proxy Manager - Phone Auth:</strong> ' . 
                     esc_html__('This addon requires Headless Proxy Manager plugin to be active. Please activate the main plugin first.', 'headless-proxy-manager') . 
                     '</p></div>';
            }
        });
        return;
    }
    
    // Main plugin is active, initialize addon
    new HPM_Phone_Auth_Addon();
}, 20);

