import { WC_API_BASE, WC_CONSUMER_KEY, WC_CONSUMER_SECRET, WP_BASE_URL, WP_PROXY_BASE_URL } from '@/lib/config';
import { normalizeBdPhone } from './sms';

export type AuthSession = {
  token: string;
  email: string;
  username: string;
  phone?: string;
  firstName?: string;
  lastName?: string;
  customerId?: number;
  avatarUrl?: string;
};

type JwtLoginResponse = {
  token: string;
  user_email: string;
  user_nicename: string;
  user_display_name?: string;
};

type PhoneAuthResponse = {
  success: boolean;
  token: string;
  user: {
    id: number;
    email: string;
    username: string;
    display_name: string;
    customer_id?: number;
  };
};

type WooCustomer = {
  id: number;
  email: string;
  first_name?: string;
  last_name?: string;
  username?: string;
  avatar_url?: string;
  billing?: {
    phone?: string;
  };
};

function getBasicAuthHeader() {
  if (!WC_CONSUMER_KEY || !WC_CONSUMER_SECRET) return undefined;
  const auth = btoa(`${WC_CONSUMER_KEY}:${WC_CONSUMER_SECRET}`);
  return `Basic ${auth}`;
}

async function fetchWithWooAuth<T>(endpoint: string, init?: RequestInit): Promise<T> {
  const headers: Record<string, string> = {
    Accept: 'application/json',
    'Content-Type': 'application/json',
    ...(init?.headers as Record<string, string>),
  };

  const basicAuth = getBasicAuthHeader();
  if (basicAuth) {
    headers.Authorization = basicAuth;
  }

  const resp = await fetch(`${WC_API_BASE}${endpoint}`, {
    ...init,
    headers,
  });

  if (!resp.ok) {
    const errorText = await resp.text().catch(() => resp.statusText);
    throw new Error(errorText || 'WooCommerce request failed');
  }

  return resp.json();
}

async function fetchCustomerByEmail(email: string): Promise<WooCustomer | null> {
  const customers = await fetchWithWooAuth<WooCustomer[]>(
    `/customers?search=${encodeURIComponent(email)}&per_page=1`,
    { method: 'GET' },
  );
  if (!customers || !customers.length) return null;
  return customers[0];
}

async function fetchCustomerByPhone(phone: string): Promise<WooCustomer | null> {
  const normalized = normalizeBdPhone(phone);
  if (!normalized) return null;
  
  // Search by billing phone
  const customers = await fetchWithWooAuth<WooCustomer[]>(
    `/customers?per_page=100`,
    { method: 'GET' },
  );
  if (!customers || !customers.length) return null;
  
  // Find customer with matching phone
  const customer = customers.find(c => {
    const billingPhone = c.billing?.phone;
    if (!billingPhone) return false;
    return normalizeBdPhone(billingPhone) === normalized;
  });
  
  return customer || null;
}

export async function login(username: string, password: string): Promise<AuthSession> {
  const resp = await fetch(`${WP_BASE_URL}/wp-json/jwt-auth/v1/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });

  if (!resp.ok) {
    const error = await resp.json().catch(() => ({}));
    throw new Error(error.message || 'Unable to log in. Please check your credentials.');
  }

  const data = (await resp.json()) as JwtLoginResponse;
  const customer = await fetchCustomerByEmail(data.user_email);

  return {
    token: data.token,
    email: data.user_email,
    username: data.user_nicename,
    firstName: customer?.first_name || data.user_display_name,
    lastName: customer?.last_name,
    customerId: customer?.id,
    avatarUrl: customer?.avatar_url,
  };
}

export async function loginWithPhone(phone: string, password: string): Promise<AuthSession> {
  const normalized = normalizeBdPhone(phone);
  if (!normalized) {
    throw new Error('Invalid phone number format');
  }

  const resp = await fetch(`${WP_PROXY_BASE_URL}/auth/phone-login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ phone: normalized, password }),
  });

  if (!resp.ok) {
    const error = await resp.json().catch(() => ({}));
    throw new Error(error.message || 'Unable to log in. Please check your credentials.');
  }

  const data = (await resp.json()) as PhoneAuthResponse;
  const customer = await fetchCustomerByPhone(normalized);

  return {
    token: data.token,
    email: data.user.email,
    username: data.user.username,
    phone: normalized,
    firstName: customer?.first_name || data.user.display_name,
    lastName: customer?.last_name,
    customerId: data.user.customer_id || customer?.id,
    avatarUrl: customer?.avatar_url,
  };
}

export async function sendOtp(phone: string): Promise<{ success: boolean; phone: string }> {
  const normalized = normalizeBdPhone(phone);
  if (!normalized) {
    throw new Error('Invalid phone number format');
  }

  const resp = await fetch(`${WP_PROXY_BASE_URL}/auth/send-otp`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ phone: normalized }),
  });

  if (!resp.ok) {
    const error = await resp.json().catch(() => ({}));
    throw new Error(error.message || 'Failed to send OTP');
  }

  const data = await resp.json();
  return { success: data.success, phone: data.phone || normalized };
}

export async function verifyOtp(phone: string, otp: string): Promise<AuthSession> {
  const normalized = normalizeBdPhone(phone);
  if (!normalized) {
    throw new Error('Invalid phone number format');
  }

  const resp = await fetch(`${WP_PROXY_BASE_URL}/auth/verify-otp`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ phone: normalized, otp }),
  });

  if (!resp.ok) {
    const error = await resp.json().catch(() => ({}));
    throw new Error(error.message || 'Invalid or expired OTP');
  }

  const data = (await resp.json()) as PhoneAuthResponse;
  const customer = await fetchCustomerByPhone(normalized);

  return {
    token: data.token,
    email: data.user.email,
    username: data.user.username,
    phone: normalized,
    firstName: customer?.first_name || data.user.display_name,
    lastName: customer?.last_name,
    customerId: data.user.customer_id || customer?.id,
    avatarUrl: customer?.avatar_url,
  };
}

export async function signup(payload: {
  email: string;
  username: string;
  password: string;
  firstName?: string;
  lastName?: string;
}) {
  const basicAuth = getBasicAuthHeader();
  if (!basicAuth) {
    throw new Error('Missing WooCommerce consumer key/secret in environment.');
  }

  await fetchWithWooAuth<WooCustomer>('/customers', {
    method: 'POST',
    body: JSON.stringify({
      email: payload.email,
      username: payload.username,
      password: payload.password,
      first_name: payload.firstName,
      last_name: payload.lastName,
    }),
  });

  // Auto-login after successful signup
  return login(payload.username, payload.password);
}

export async function signupWithPhone(payload: {
  phone: string;
  password: string;
  firstName?: string;
  lastName?: string;
  email?: string;
}): Promise<AuthSession> {
  // Send phone as-is (11 digits or normalized), backend will handle it
  const phone = payload.phone.trim();

  const resp = await fetch(`${WP_PROXY_BASE_URL}/auth/phone-signup`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      phone: phone,
      password: payload.password,
      firstName: payload.firstName,
      lastName: payload.lastName,
      email: payload.email,
    }),
  });

  if (!resp.ok) {
    const error = await resp.json().catch(() => ({}));
    throw new Error(error.message || 'Failed to create account');
  }

  const data = (await resp.json()) as PhoneAuthResponse;
  const normalized = normalizeBdPhone(phone);
  const customer = normalized ? await fetchCustomerByPhone(normalized) : null;

  return {
    token: data.token,
    email: data.user.email,
    username: data.user.username,
    phone: normalized || phone,
    firstName: customer?.first_name || payload.firstName,
    lastName: customer?.last_name || payload.lastName,
    customerId: data.user.customer_id || customer?.id,
    avatarUrl: customer?.avatar_url,
  };
}

export async function refreshCustomer(email: string) {
  return fetchCustomerByEmail(email);
}

export async function refreshCustomerByPhone(phone: string) {
  return fetchCustomerByPhone(phone);
}

export async function checkPhoneExists(phone: string): Promise<{ exists: boolean; phone: string }> {
  // Send phone as-is (11 digits format), backend will handle normalization
  const phoneToCheck = phone.trim();

  const resp = await fetch(`${WP_PROXY_BASE_URL}/auth/check-phone`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ phone: phoneToCheck }),
  });

  if (!resp.ok) {
    const error = await resp.json().catch(() => ({}));
    throw new Error(error.message || 'Failed to check phone number');
  }

  const data = await resp.json();
  return { exists: data.exists || false, phone: data.phone || phoneToCheck };
}

