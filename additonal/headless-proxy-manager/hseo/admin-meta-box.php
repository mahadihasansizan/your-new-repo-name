<?php
/**
 * HSEO Admin Meta Box Template
 * This file is included by the Headless Proxy Manager plugin to render the SEO meta box
 * 
 * Available variables:
 * - $post: WordPress post object
 * - $seo_data: Array of existing SEO data from database
 * - $meta_title, $meta_description, $meta_keywords: Basic SEO fields
 * - $og_title, $og_description, $og_image: Open Graph fields
 * - $twitter_title, $twitter_description: Twitter Card fields
 * - $canonical_url: Canonical URL
 * - $robots_index, $robots_follow: Robots meta
 * - $schema_data, $faq_data: Schema and FAQ data (for products)
 */

if (!defined('ABSPATH')) exit;
?>

<style>
.hseo-meta-box { margin-top: 15px; }
.hseo-meta-box .hseo-section { margin-bottom: 25px; padding-bottom: 20px; border-bottom: 1px solid #ddd; }
.hseo-meta-box .hseo-section:last-child { border-bottom: none; }
.hseo-meta-box .hseo-section-title { font-size: 14px; font-weight: 600; margin-bottom: 12px; color: #23282d; }
.hseo-meta-box .hseo-field { margin-bottom: 15px; }
.hseo-meta-box .hseo-field label { display: block; font-weight: 600; margin-bottom: 5px; }
.hseo-meta-box .hseo-field input[type="text"], .hseo-meta-box .hseo-field input[type="url"] { width: 100%; }
.hseo-meta-box .hseo-field textarea { width: 100%; min-height: 80px; }
.hseo-meta-box .hseo-field-description { font-size: 12px; color: #666; margin-top: 5px; font-style: italic; }
.hseo-meta-box .hseo-radio-group { display: flex; gap: 20px; margin-top: 5px; }
.hseo-meta-box .hseo-radio-group label { font-weight: normal; display: inline-flex; align-items: center; gap: 5px; }
</style>

<div class="hseo-meta-box">
    <!-- Basic SEO Section -->
    <div class="hseo-section">
        <div class="hseo-section-title">Basic SEO</div>
        
        <div class="hseo-field">
            <label for="hseo_meta_title">Meta Title</label>
            <input type="text" id="hseo_meta_title" name="hseo_meta_title" value="<?php echo esc_attr($meta_title); ?>" class="regular-text" />
            <p class="hseo-field-description">Title shown in search results (50-60 characters recommended)</p>
        </div>
        
        <div class="hseo-field">
            <label for="hseo_meta_description">Meta Description</label>
            <textarea id="hseo_meta_description" name="hseo_meta_description" rows="3" class="large-text"><?php echo esc_textarea($meta_description); ?></textarea>
            <p class="hseo-field-description">Description shown in search results (150-160 characters recommended)</p>
        </div>
        
        <div class="hseo-field">
            <label for="hseo_meta_keywords">Meta Keywords</label>
            <input type="text" id="hseo_meta_keywords" name="hseo_meta_keywords" value="<?php echo esc_attr($meta_keywords); ?>" class="regular-text" />
            <p class="hseo-field-description">Comma-separated keywords</p>
        </div>
        
        <div class="hseo-field">
            <label for="hseo_canonical_url">Canonical URL</label>
            <input type="url" id="hseo_canonical_url" name="hseo_canonical_url" value="<?php echo esc_url($canonical_url); ?>" class="regular-text" />
            <p class="hseo-field-description">Preferred URL for this content (leave empty for auto-generated)</p>
        </div>
        
        <div class="hseo-field">
            <label>Robots</label>
            <div class="hseo-radio-group">
                <div>
                    <label><input type="radio" name="hseo_robots_index" value="index" <?php checked($robots_index, 'index'); ?> /> Index</label>
                    <label><input type="radio" name="hseo_robots_index" value="noindex" <?php checked($robots_index, 'noindex'); ?> /> Noindex</label>
                </div>
                <div>
                    <label><input type="radio" name="hseo_robots_follow" value="follow" <?php checked($robots_follow, 'follow'); ?> /> Follow</label>
                    <label><input type="radio" name="hseo_robots_follow" value="nofollow" <?php checked($robots_follow, 'nofollow'); ?> /> Nofollow</label>
                </div>
            </div>
        </div>
    </div>
    
    <!-- Open Graph (Facebook) Section -->
    <div class="hseo-section">
        <div class="hseo-section-title">Open Graph (Facebook)</div>
        
        <div class="hseo-field">
            <label for="hseo_og_title">OG Title</label>
            <input type="text" id="hseo_og_title" name="hseo_og_title" value="<?php echo esc_attr($og_title); ?>" class="regular-text" />
            <p class="hseo-field-description">Leave empty to use meta title</p>
        </div>
        
        <div class="hseo-field">
            <label for="hseo_og_description">OG Description</label>
            <textarea id="hseo_og_description" name="hseo_og_description" rows="3" class="large-text"><?php echo esc_textarea($og_description); ?></textarea>
            <p class="hseo-field-description">Leave empty to use meta description</p>
        </div>
        
        <div class="hseo-field">
            <label for="hseo_og_image">OG Image</label>
            <input type="url" id="hseo_og_image" name="hseo_og_image" value="<?php echo esc_url($og_image); ?>" class="regular-text" />
            <p class="hseo-field-description">Open Graph image URL (recommended: 1200x630px)</p>
        </div>
        
        <div class="hseo-field">
            <label for="hseo_og_type">OG Type</label>
            <select id="hseo_og_type" name="hseo_og_type">
                <?php $og_type = ($seo_data && isset($seo_data['og_type'])) ? $seo_data['og_type'] : 'website'; ?>
                <option value="website" <?php selected($og_type, 'website'); ?>>Website</option>
                <option value="article" <?php selected($og_type, 'article'); ?>>Article</option>
                <option value="product" <?php selected($og_type, 'product'); ?>>Product</option>
            </select>
        </div>
    </div>
    
    <!-- Twitter Card Section -->
    <div class="hseo-section">
        <div class="hseo-section-title">Twitter Card</div>
        
        <div class="hseo-field">
            <label for="hseo_twitter_title">Twitter Title</label>
            <input type="text" id="hseo_twitter_title" name="hseo_twitter_title" value="<?php echo esc_attr($twitter_title); ?>" class="regular-text" />
            <p class="hseo-field-description">Leave empty to use OG title</p>
        </div>
        
        <div class="hseo-field">
            <label for="hseo_twitter_description">Twitter Description</label>
            <textarea id="hseo_twitter_description" name="hseo_twitter_description" rows="3" class="large-text"><?php echo esc_textarea($twitter_description); ?></textarea>
            <p class="hseo-field-description">Leave empty to use OG description</p>
        </div>
        
        <div class="hseo-field">
            <label for="hseo_twitter_image">Twitter Image</label>
            <input type="url" id="hseo_twitter_image" name="hseo_twitter_image" value="<?php echo esc_url(($seo_data && isset($seo_data['twitter_image'])) ? $seo_data['twitter_image'] : ''); ?>" class="regular-text" />
            <p class="hseo-field-description">Leave empty to use OG image</p>
        </div>
        
        <div class="hseo-field">
            <label for="hseo_twitter_card">Twitter Card Type</label>
            <select id="hseo_twitter_card" name="hseo_twitter_card">
                <?php $twitter_card = ($seo_data && isset($seo_data['twitter_card'])) ? $seo_data['twitter_card'] : 'summary_large_image'; ?>
                <option value="summary_large_image" <?php selected($twitter_card, 'summary_large_image'); ?>>Summary Large Image</option>
                <option value="summary" <?php selected($twitter_card, 'summary'); ?>>Summary</option>
                <option value="player" <?php selected($twitter_card, 'player'); ?>>Player</option>
                <option value="app" <?php selected($twitter_card, 'app'); ?>>App</option>
            </select>
        </div>
    </div>
    
    <?php if ($post->post_type === 'product'): ?>
    <!-- Schema & FAQ Section (Products Only) -->
    <div class="hseo-section">
        <div class="hseo-section-title">Structured Data (Products Only)</div>
        
        <div class="hseo-field">
            <label for="hseo_schema_data">Schema JSON-LD</label>
            <textarea id="hseo_schema_data" name="hseo_schema_data" rows="8" class="large-text code"><?php echo esc_textarea($schema_data ? json_encode($schema_data, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES) : ''); ?></textarea>
            <p class="hseo-field-description">JSON-LD structured data (optional, for advanced schema markup)</p>
        </div>
        
        <div class="hseo-field">
            <label for="hseo_faq_data">FAQ Data</label>
            <textarea id="hseo_faq_data" name="hseo_faq_data" rows="8" class="large-text code"><?php echo esc_textarea($faq_data ? json_encode($faq_data, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES) : ''); ?></textarea>
            <p class="hseo-field-description">FAQ structured data in JSON format (optional)</p>
        </div>
    </div>
    <?php endif; ?>
    
    <?php
    // Get the route path that will be used (need to access via the class instance)
    $route_path = '/' . $post->post_name;
    if ($post->post_type === 'product') {
        $product = function_exists('wc_get_product') ? wc_get_product($post->ID) : null;
        if ($product) {
            $route_path = '/product/' . $product->get_slug();
        }
    }
    ?>
    <p class="description" style="margin-top: 20px; padding-top: 15px; border-top: 1px solid #ddd;">
        <strong>Note:</strong> The route path for this page will be automatically set to <code><?php echo esc_html($route_path); ?></code> when saved. This path will be used by the frontend to fetch SEO data.
    </p>
</div>
