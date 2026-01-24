'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { toast } from 'sonner';
import AuthModal from '@/components/auth/AuthModal';
import { useAuth } from '@/context/AuthContext';
import { checkPhoneExists } from '@/services/auth';
import { useCartStore } from '@/store/cartStore';
import {
  calculateShippingRates,
  createOrder,
  getCountryStates,
  getDefaultCountryStates,
  getPaymentGateways,
  getStoreContext,
  validateOrderData,
  proxyRequest,
  type WooShippingRate,
  type WooState,
  type WooStoreContext
} from '@/lib/woocommerce';
import { setCurrencyCode as setGlobalCurrencyCode, setCurrencySymbol as setGlobalCurrencySymbol, toWooAttributeTaxonomyKey } from '@/lib/utils';
import OrderSummary from '@/components/checkout/OrderSummary';
import {
  ArrowLeft,
  RefreshCw,
  User
} from 'lucide-react';
import { trackInitiateCheckout, generateEventId } from '@/lib/facebook-pixel';
import { trackInitiateCheckout as trackInitiateCheckoutAPI } from '@/app/actions/facebook-tracking';

const FloatingField: React.FC<{
  id: string;
  label: string;
  placeholder?: string;
  value: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
  error?: string;
  required?: boolean;
}> = ({ id, label, placeholder, value, onChange, onBlur, error, required }) => {
  const [focused, setFocused] = useState(false);
  const borderClass = error ? 'border-red-500' : value ? 'border-green-500' : 'border-gray-300';
  const shrink = focused || Boolean(value);

  return (
    <div className="relative">
      <input
        id={id}
        value={value}
        type="text"
        onChange={(event) => onChange(event.target.value)}
        onFocus={() => setFocused(true)}
        onBlur={() => {
          setFocused(false);
          onBlur?.();
        }}
        placeholder={placeholder ?? ''}
        aria-invalid={!!error}
        className={`w-full px-3 py-2 border rounded focus:ring-2 focus:ring-primary/30 ${borderClass} bg-white transition`}
      />
      <label
        htmlFor={id}
        className={`absolute left-3 transition-all duration-150 ${shrink ? '-top-2 text-xs text-muted-foreground bg-white px-1' : 'top-2 text-sm text-gray-400'}`}
      >
        {label}
        {required && ' *'}
      </label>
      {error && <p className="text-red-500 text-xs mt-1">{error}</p>}
    </div>
  );
};

const SearchableSelect: React.FC<{
  value: string;
  onChange: (value: string) => void;
  options: { code: string; name: string }[];
  placeholder?: string;
  disabled?: boolean;
  error?: string;
}> = ({ value, onChange, options, placeholder, disabled, error }) => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const ref = useRef<HTMLDivElement>(null);
  const selectedOption = useMemo(
    () => options.find((option) => option.code === value),
    [options, value]
  );

  useEffect(() => {
    const listener = (event: MouseEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('click', listener);
    return () => document.removeEventListener('click', listener);
  }, []);

  const filtered = query ? options.filter((option) => option.name.toLowerCase().includes(query.toLowerCase())) : options;

  return (
    <div className="relative" ref={ref}>
      <input
        value={open ? query : selectedOption?.name || query}
        onChange={(event) => {
          setQuery(event.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        disabled={disabled}
        placeholder={placeholder}
        className={`w-full px-3 py-2 border rounded text-sm focus:ring-2 focus:ring-primary/30 ${error ? 'border-red-500' : 'border-gray-300'} bg-white`}
      />
      {open && !disabled && (
        <ul className="absolute z-40 left-0 right-0 mt-1 max-h-48 overflow-auto bg-white border rounded shadow-sm">
          {filtered.length === 0 ? (
            <li className="px-3 py-2 text-sm text-muted-foreground">No results</li>
          ) : (
            filtered.map((option) => (
              <li
                key={option.code}
                className="px-3 py-2 hover:bg-primary/10 cursor-pointer text-sm"
                onClick={() => {
                  onChange(option.code);
                  setQuery(option.name);
                  setOpen(false);
                }}
              >
                {option.name}
              </li>
            ))
          )}
        </ul>
      )}
      {error && <p className="text-red-500 text-xs mt-1">{error}</p>}
    </div>
  );
};

const CheckoutPage = () => {
  const router = useRouter();
  const { isAuthenticated, session } = useAuth();
  const cartStore = useCartStore();
  const {
    items,
    getTotalPrice,
    clearCart,
    applyCoupon,
    removeCoupon,
    couponCode,
    couponApplied,
    couponDiscount,
    couponLoading,
    initiateCheckoutTracked,
    setInitiateCheckoutTracked,
  } = cartStore;

  const [hydrated, setHydrated] = useState(false);
  const [storeContext, setStoreContext] = useState<WooStoreContext | null>(null);
  const [currencyCode, setCurrencyCode] = useState('');
  const [currencySymbol, setCurrencySymbol] = useState('');
  const [states, setStates] = useState<WooState[]>([]);
  const [loadingStates, setLoadingStates] = useState(true);
  const [paymentMethods, setPaymentMethods] = useState<any[]>([]);
  const [selectedPaymentId, setSelectedPaymentId] = useState<string>('cod');
  const [selectedPaymentTitle, setSelectedPaymentTitle] = useState<string>('Cash on delivery');
  const [shippingRates, setShippingRates] = useState<WooShippingRate[]>([]);
  const [selectedShippingId, setSelectedShippingId] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    email: '',
    address: '',
    state: '',
    thana: '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [shippingLoading, setShippingLoading] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [createAccountChecked, setCreateAccountChecked] = useState(false);
  const [accountPassword, setAccountPassword] = useState('');

  const [authModalOpen, setAuthModalOpen] = useState(false);
  const authModalTab: 'login' | 'signup' = 'login';
  const [checkingPhone, setCheckingPhone] = useState(false);

  useEffect(() => {
    const loadStoreContext = async () => {
      setLoadingStates(true);
      try {
        const ctx = await getStoreContext();
        setStoreContext(ctx);
        setCurrencyCode(ctx?.currency || '');
        const symbol = ctx?.currency_symbol || ctx?.currency || '';
        setCurrencySymbol(symbol.endsWith(' ') ? symbol : `${symbol} `);
        setGlobalCurrencyCode(ctx?.currency || '');
        setGlobalCurrencySymbol(symbol.endsWith(' ') ? symbol : `${symbol} `);
        // Load states for default country (country field is hidden, defaults to BD)
        const defaultStates = await getDefaultCountryStates();
        setStates(defaultStates);
      } finally {
        setLoadingStates(false);
      }
    };
    loadStoreContext();
  }, []);

  useEffect(() => {
    const fetchPayments = async () => {
      try {
        const methods = await getPaymentGateways();
        const enabled = methods.filter((m: any) => m.enabled);
        setPaymentMethods(enabled);
        if (enabled.length > 0) {
          setSelectedPaymentId(enabled[0].id || 'cod');
          setSelectedPaymentTitle(enabled[0].title || enabled[0].id || 'Cash on delivery');
        }
      } catch (err) {
        console.error('Failed to load payment methods', err);
      }
    };
    fetchPayments();
  }, []);

  useEffect(() => {
    const loadStates = async () => {
      // Use default country (BD) for loading states
      const defaultCountry = storeContext?.default_country || 'BD';
      setLoadingStates(true);
      try {
        const result = await getCountryStates(defaultCountry);
        setStates(result);
      } catch (err) {
        console.error('Failed to load states for country', err);
      } finally {
        setLoadingStates(false);
      }
    };
    loadStates();
  }, [storeContext]);

  const refreshShippingRates = useCallback(async () => {
    if (!items.length) return;
    setShippingLoading(true);
    const country = storeContext?.default_country || 'BD';
    const payload = {
      shipping: {
        country,
        state: formData.state,
        city: formData.thana || '',
        postcode: '',
        address_1: formData.address,
        address_2: '',
      },
      billing: {
        country,
        state: formData.state,
      },
      line_items: items.map((item: any) => ({
        product_id: Number(item.productId),
        variation_id: item.variationId ? Number(item.variationId) : undefined,
        quantity: Number(item.quantity),
      })),
      ...(couponApplied && couponCode ? { coupon_lines: [{ code: couponCode }] } : {}),
    };

    try {
      const result = await calculateShippingRates(payload);
      const rates = result?.rates || [];
      setShippingRates(rates);
      if (rates.length > 0) {
        const preferred = rates.find((rate) => rate.id === result?.selected_rate_id) || rates[0];
        setSelectedShippingId(preferred.id);
      }
    } catch (error) {
      console.error('shipping rates', error);
      toast.error('Unable to calculate shipping');
    } finally {
      setShippingLoading(false);
    }
  }, [items, formData.state, formData.address, formData.thana, storeContext, couponApplied, couponCode]);

  useEffect(() => {
    refreshShippingRates();
  }, [refreshShippingRates]);

  useEffect(() => {
    setHydrated(true);
    cartStore.closeCart();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Track InitiateCheckout event when checkout page loads
  useEffect(() => {
    if (!hydrated || !items.length || initiateCheckoutTracked || typeof window === 'undefined') return;

    const subtotal = getTotalPrice();
    const contentIds = items.map((item: any) => 
      item.variationId ? String(item.variationId) : String(item.productId)
    );
    const eventId = generateEventId('initiatecheckout');

    // Track via Pixel (client-side)
    trackInitiateCheckout({
      value: subtotal,
      currency: currencyCode || 'BDT',
      numItems: items.reduce((sum: number, item: any) => sum + item.quantity, 0),
      contentIds: contentIds,
      eventID: eventId,
    });

    // Track via Conversions API (server-side)
    trackInitiateCheckoutAPI({
      value: subtotal,
      currency: currencyCode || 'BDT',
      numItems: items.reduce((sum: number, item: any) => sum + item.quantity, 0),
      contentIds: contentIds,
    }).catch((error) => {
      console.error('Error tracking InitiateCheckout with Facebook Conversions API:', error);
    });

    setInitiateCheckoutTracked(true);
  }, [hydrated, items, getTotalPrice, currencyCode, initiateCheckoutTracked, setInitiateCheckoutTracked]);

  // Track if we've already fetched the address to avoid refetching
  const addressFetchedRef = useRef<string | number | null>(null);

  // Reset address fetch when customer changes
  useEffect(() => {
    if (session?.customerId !== addressFetchedRef.current) {
      addressFetchedRef.current = null;
    }
  }, [session?.customerId]);

  // Auto-fetch customer address when authenticated
  useEffect(() => {
    const fetchCustomerAddress = async () => {
      if (!isAuthenticated || !session?.customerId) return;
      if (addressFetchedRef.current === session.customerId) return; // Already fetched for this customer

      // Validate customerId is a valid number
      const customerId = Number(session.customerId);
      if (!customerId || isNaN(customerId) || customerId <= 0) {
        console.warn('Invalid customer ID:', session.customerId);
        addressFetchedRef.current = session.customerId; // Mark as fetched to prevent retries
        return;
      }

      try {
        // Fetch customer data
        const customer = await proxyRequest(
          `/customers/${customerId}`,
          {},
          'GET'
        ) as {
          first_name?: string;
          last_name?: string;
          email?: string;
          billing?: {
            first_name?: string;
            last_name?: string;
            phone?: string;
            email?: string;
            address_1?: string;
            city?: string;
            state?: string;
          };
        };

        // Use billing address from customer if available
        const billing = customer.billing || {};
        const firstName = billing.first_name || customer.first_name || '';
        const lastName = billing.last_name || customer.last_name || '';
        const fullName = `${firstName} ${lastName}`.trim() || session.firstName || '';
        
        let addressData = {
          name: fullName,
          phone: billing.phone || '',
          email: billing.email || customer.email || session.email || '',
          address: billing.address_1 || '',
          thana: billing.city || '',
          state: billing.state || '',
        };

        // If address fields are missing, try to fetch from last order
        if (!addressData.address || !addressData.thana || !addressData.state) {
          try {
            const orders = await proxyRequest(
              `/orders`,
              {
                customer: customerId,
                per_page: 1,
                orderby: 'date',
                order: 'desc',
              },
              'GET'
            ) as Array<{
              billing?: {
                address_1?: string;
                city?: string;
                state?: string;
                phone?: string;
                email?: string;
                first_name?: string;
                last_name?: string;
              };
              shipping?: {
                address_1?: string;
                city?: string;
                state?: string;
              };
            }>;

            if (orders && orders.length > 0) {
              const lastOrder = orders[0];
              const orderBilling = lastOrder.billing || {};
              const orderShipping = lastOrder.shipping || {};
              
              // Use order billing/shipping to fill missing fields
              if (!addressData.address && orderBilling.address_1) {
                addressData.address = orderBilling.address_1;
              }
              if (!addressData.thana && orderBilling.city) {
                addressData.thana = orderBilling.city;
              }
              if (!addressData.state && orderBilling.state) {
                addressData.state = orderBilling.state;
              }
              
              // Fallback to shipping if billing is missing
              if (!addressData.address && orderShipping.address_1) {
                addressData.address = orderShipping.address_1;
              }
              if (!addressData.thana && orderShipping.city) {
                addressData.thana = orderShipping.city;
              }
              if (!addressData.state && orderShipping.state) {
                addressData.state = orderShipping.state;
              }

              // Also update phone/email from order if missing
              if (!addressData.phone && orderBilling.phone) {
                addressData.phone = orderBilling.phone;
              }
              if (!addressData.email && orderBilling.email) {
                addressData.email = orderBilling.email;
              }
            }
          } catch (orderError) {
            console.warn('Failed to fetch last order:', orderError);
            // Continue with customer data only
          }
        }
        
        setFormData((prev) => {
          // Only update empty fields to avoid overwriting user input
          return {
            name: prev.name || addressData.name,
            phone: prev.phone || addressData.phone,
            email: prev.email || addressData.email,
            address: prev.address || addressData.address,
            thana: prev.thana || addressData.thana,
            state: prev.state || addressData.state,
          };
        });
        addressFetchedRef.current = session.customerId;
      } catch (error: any) {
        // Handle 404 errors (customer not found) gracefully
        const isNotFoundError = error?.message?.includes('404') || 
                                error?.message?.includes('wc_user_invalid_id') ||
                                error?.message?.includes('Invalid user ID');
        
        if (isNotFoundError) {
          // Customer doesn't exist in WooCommerce, try to fetch from orders instead
          console.log('Customer not found in WooCommerce, trying to fetch from orders...');
          try {
            const orders = await proxyRequest(
              `/orders`,
              {
                customer: customerId,
                per_page: 1,
                orderby: 'date',
                order: 'desc',
              },
              'GET'
            ) as Array<{
              billing?: {
                address_1?: string;
                city?: string;
                state?: string;
                phone?: string;
                email?: string;
                first_name?: string;
                last_name?: string;
              };
              shipping?: {
                address_1?: string;
                city?: string;
                state?: string;
              };
            }>;

            if (orders && orders.length > 0) {
              const lastOrder = orders[0];
              const orderBilling = lastOrder.billing || {};
              
              setFormData((prev) => {
                return {
                  name: prev.name || [orderBilling.first_name, orderBilling.last_name].filter(Boolean).join(' ').trim(),
                  phone: prev.phone || orderBilling.phone || '',
                  email: prev.email || orderBilling.email || session.email || '',
                  address: prev.address || orderBilling.address_1 || '',
                  thana: prev.thana || orderBilling.city || '',
                  state: prev.state || orderBilling.state || '',
                };
              });
            }
          } catch (orderError) {
            // Silently fail - user can manually enter address
            console.log('Could not fetch address from orders either');
          }
        } else {
          // Other errors - log but don't show to user
          console.warn('Failed to fetch customer address:', error);
        }
        
        addressFetchedRef.current = session.customerId; // Mark as fetched even on error to prevent retries
      }
    };

    fetchCustomerAddress();
  }, [isAuthenticated, session?.customerId, session?.email, session?.firstName]);

  // Clear phone exists warning when user logs in
  useEffect(() => {
    if (isAuthenticated) {
      setPhoneExists(false);
      setErrors((prev) => {
        const next = { ...prev };
        if (next.phone && next.phone.includes('already has an account')) {
          delete next.phone;
        }
        return next;
      });
    }
  }, [isAuthenticated]);

  const [phoneExists, setPhoneExists] = useState(false);

  const checkPhoneNumber = useCallback(async (phone: string) => {
    if (!phone.trim() || phone.trim().length !== 11) {
      setPhoneExists(false);
      return;
    }

    // Only check if phone is valid format (11 digits starting with 01)
    if (!/^01\d{9}$/.test(phone.trim())) {
      setPhoneExists(false);
      return;
    }

    setCheckingPhone(true);
    try {
      const result = await checkPhoneExists(phone.trim());
      if (result.exists && !isAuthenticated) {
        setPhoneExists(true);
        setErrors((prev) => {
          const next = { ...prev };
          // Don't set error, just mark that phone exists
          return next;
        });
      } else {
        setPhoneExists(false);
        setErrors((prev) => {
          const next = { ...prev };
          // Only remove the "already has account" error, keep other validation errors
          if (next.phone && next.phone.includes('already has an account')) {
            delete next.phone;
          }
          return next;
        });
      }
    } catch (err: any) {
      // Silently fail - don't show error if check fails
      console.warn('Failed to check phone:', err);
      setPhoneExists(false);
    } finally {
      setCheckingPhone(false);
    }
  }, [isAuthenticated]);

  // Debounced phone check
  useEffect(() => {
    if (!formData.phone.trim() || formData.phone.trim().length !== 11) {
      return;
    }

    if (!/^01\d{9}$/.test(formData.phone.trim())) {
      return;
    }

    // Skip check if user is authenticated
    if (isAuthenticated) {
      return;
    }

    const timeoutId = setTimeout(() => {
      checkPhoneNumber(formData.phone);
    }, 800);

    return () => clearTimeout(timeoutId);
  }, [formData.phone, checkPhoneNumber, isAuthenticated]);

  const updateField = (field: keyof typeof formData, value: string) => {
    setFormData((prev) => {
      if (prev[field] === value) return prev;
      return { ...prev, [field]: value };
    });
    setErrors((prev) => {
      const next = { ...prev };
      if (!value.trim()) {
        if (['name', 'phone', 'address', 'state', 'thana'].includes(field)) {
          next[field] = `${field.charAt(0).toUpperCase() + field.slice(1)} is required`;
        }
      } else {
        // Clear phone error if user is authenticated or if it's not the "account exists" error
        if (field === 'phone' && isAuthenticated) {
          delete next.phone;
        } else if (field === 'phone' && next.phone && !next.phone.includes('already has an account')) {
          delete next.phone;
        }
      }
      if (field === 'phone' && value && !/^\d{11}$/.test(value)) {
        next.phone = 'Phone must be exactly 11 digits';
      }
      if (field === 'email' && createAccountChecked && !value.trim()) {
        next.email = 'Email is required to create an account';
      } else if (field === 'email' && value.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim())) {
        next.email = 'Please enter a valid email address';
      } else if (field === 'email') {
        delete next.email;
      }
      return next;
    });
  };

  const selectedShipping = shippingRates.find((r) => r.id === selectedShippingId) || shippingRates[0];
  const subtotal = getTotalPrice();
  const shippingCost = selectedShipping ? Number(selectedShipping.total || 0) : 0;
  const grandTotal = Math.max(0, subtotal - (couponApplied ? couponDiscount : 0)) + shippingCost;



  const handleSubmit = async (event?: React.FormEvent) => {
    event?.preventDefault();

    // Prevent order if phone exists and user is not logged in
    if (phoneExists && !isAuthenticated) {
      toast.error('This phone number already has an account. Please log in first or use a different phone number.');
      setAuthModalOpen(true);
      return;
    }

    if (createAccountChecked && !isAuthenticated) {
      const email = formData.email.trim();
      if (!email) {
        toast.error('Email is required to create an account');
        setTouched((prev) => ({ ...prev, email: true }));
        setErrors((prev) => ({ ...prev, email: 'Email is required to create an account' }));
        return;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        toast.error('Please enter a valid email address');
        setTouched((prev) => ({ ...prev, email: true }));
        setErrors((prev) => ({ ...prev, email: 'Please enter a valid email address' }));
        return;
      }
    }

    const newErrors: Record<string, string> = {};
    if (!formData.name.trim()) newErrors.name = 'Name is required';
    if (!formData.phone.trim()) newErrors.phone = 'Phone is required';
    else if (!/^\d{11}$/.test(formData.phone.trim())) newErrors.phone = 'Phone must be exactly 11 digits';
    if (createAccountChecked && !isAuthenticated) {
      if (!formData.email.trim()) newErrors.email = 'Email is required to create an account';
      else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) newErrors.email = 'Please enter a valid email address';
    }
    if (!formData.address.trim()) newErrors.address = 'Address is required';
    if (!formData.state) newErrors.state = 'State is required';
    if (!formData.thana.trim()) newErrors.thana = 'Thana is required';
    setErrors(newErrors);

    setTouched({
      name: true,
      phone: true,
      email: true,
      address: true,
      state: true,
      thana: true,
    });

    if (Object.keys(newErrors).length > 0) {
      const errorMessages = Object.values(newErrors);
      toast.error(`Please fix the following errors:\n${errorMessages.join('\n')}`);
      return;
    }

    const invalidItems = items.filter((item: any) =>
      !item.productId ||
      item.productId <= 0 ||
      isNaN(item.productId) ||
      item.quantity <= 0 ||
      isNaN(item.quantity)
    );

    if (invalidItems.length > 0) {
      console.error('Invalid cart items found:', invalidItems);
      toast.error('Some items in your cart are invalid. Please remove them and try again.');
      return;
    }

    if (shippingLoading && !selectedShipping) {
      toast.error('Calculating shipping, please try again in a moment.');
      return;
    }

    setIsProcessing(true);

    const email = formData.email?.trim() ? formData.email.trim() : `${formData.phone}+${items.length}@kitchenhero.xyz`;

    const selectedState = states.find((s) => s.code === formData.state) || states.find((s) => s.name === formData.state);
    const stateCode = selectedState ? selectedState.code : formData.state;
    const stateName = selectedState ? selectedState.name : formData.state;
    const countryCode = storeContext?.default_country || 'BD';

    const shippingLine = selectedShipping
      ? {
        method_id: selectedShipping.method_id,
        method_title: selectedShipping.label || 'Shipping',
        total: Number(selectedShipping.total || 0).toFixed(2),
        instance_id: selectedShipping.instance_id,
      }
      : undefined;

    const lineItems = items.map((item: any) => {
      const lineItem: any = {
        product_id: parseInt(item.productId.toString()),
        quantity: parseInt(item.quantity.toString()),
      };

      if (item.variationId && item.variationId > 0 && !isNaN(item.variationId)) {
        lineItem.variation_id = parseInt(item.variationId.toString());
      }

      if (item.attributes && Object.keys(item.attributes).length > 0) {
        lineItem.meta_data = Object.entries(item.attributes).map(([k, v]) => ({
          key: toWooAttributeTaxonomyKey(k as string),
          value: v,
        }));
      }

      return lineItem;
    });

    const nameParts = formData.name.trim().split(' ');
    const firstName = nameParts[0] || '';
    const lastName = nameParts.slice(1).join(' ') || '';

    const orderData: any = {
      payment_method: selectedPaymentId || paymentMethods[0]?.id || 'cod',
      payment_method_title: selectedPaymentTitle || paymentMethods[0]?.title || 'Cash on delivery',
      set_paid: false,
      currency: currencyCode || undefined,
      billing: {
        first_name: firstName,
        last_name: lastName,
        email,
        phone: formData.phone,
        address_1: formData.address,
        address_2: '',
        city: formData.thana || '',
        state: stateCode,
        country: countryCode,
        postcode: '',
      },
      shipping: {
        first_name: firstName,
        last_name: lastName,
        address_1: formData.address,
        address_2: '',
        city: formData.thana || '',
        state: stateCode,
        country: countryCode,
        postcode: '',
        phone: formData.phone,
      },
      meta_data: [
        { key: '_kh_state_label', value: stateName },
        { key: '_kh_shipping_rate', value: selectedShipping?.id || 'none' },
        { key: '_kh_shipping_label', value: selectedShipping?.label || 'Shipping' },
      ],
      line_items: lineItems,
      shipping_lines: shippingLine ? [shippingLine] : [],
      ...(couponApplied && couponCode ? { coupon_lines: [{ code: couponCode }] } : {}),
      ...(isAuthenticated && session?.customerId ? { customer_id: Number(session.customerId) } : {}),
    };

    try {
      const validation = validateOrderData(orderData);
      if (!validation.isValid) {
        console.error('Order validation failed:', validation.errors);
        toast.error(`Order validation failed: ${validation.errors.join(', ')}`);
        setIsProcessing(false);
        return;
      }

      const order = await createOrder(orderData);

      if (typeof window !== 'undefined') {
        try {
          sessionStorage.setItem('kitchenhero-latest-order', JSON.stringify(order));
        } catch (storageError) {
          console.warn('Failed to cache order data for confirmation page:', storageError);
        }
      }

      clearCart();
      setIsProcessing(false);
      router.push('/order-confirmation');
    } catch (err: any) {
      console.error('Order creation failed:', err);
      const errorMessage = err?.message || err?.response?.data?.message || 'Failed to place order. Please try again.';
      toast.error(errorMessage);
      setIsProcessing(false);
    }
  };

  if (isProcessing) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-muted">
        <p className="text-muted-foreground">Processing your order...</p>
      </div>
    );
  }

  if (!hydrated) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-muted/30">
        <div className="animate-pulse text-muted-foreground">Loading checkout...</div>
      </div>
    );
  }

  if (!items.length) {
    return (
      <div className="container mx-auto px-4 py-8">
        <p className="text-center">Your cart is empty.</p>
      </div>
    );
  }

  const formattedGrandTotal = `${currencySymbol.trimEnd()}${grandTotal.toFixed(2)}`;

  return (
    <>
    <div className="container mx-auto px-4 pt-6 pb-28 md:pb-6 space-y-8">
      <div className="flex items-center gap-3">
        <Button variant="ghost" onClick={() => router.back()} className="h-9 w-9">
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <h1 className="text-2xl font-semibold">Checkout</h1>
      </div>

      <div className="grid gap-8 lg:grid-cols-2">
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2">
                  <User className="h-5 w-5 text-primary" />
                  Billing information
                </CardTitle>
                {!isAuthenticated && (
                  <div className="flex items-center gap-2 text-sm">
                    <span className="text-muted-foreground">Already have account?</span>
                    <Button 
                      onClick={() => setAuthModalOpen(true)} 
                      variant="link" 
                      className="text-primary p-0 h-auto font-normal"
                    >
                      Login
                    </Button>
                  </div>
                )}
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <FloatingField id="name" label="Name" value={formData.name} onChange={(value) => updateField('name', value)} required error={touched.name ? errors.name : undefined} onBlur={() => setTouched((prev) => ({ ...prev, name: true }))} />
              <FloatingField 
                id="phone" 
                label="Phone" 
                value={formData.phone} 
                onChange={(value) => {
                  updateField('phone', value);
                  // Clear phone exists warning when user changes phone
                  if (phoneExists) {
                    setPhoneExists(false);
                  }
                }} 
                required 
                error={touched.phone ? errors.phone : undefined} 
                onBlur={() => {
                  setTouched((prev) => ({ ...prev, phone: true }));
                  if (formData.phone.trim().length === 11 && /^01\d{9}$/.test(formData.phone.trim())) {
                    checkPhoneNumber(formData.phone);
                  }
                }} 
              />
              {checkingPhone && (
                <p className="text-xs text-muted-foreground">Checking phone number...</p>
              )}
              {phoneExists && !isAuthenticated && (
                <div className="p-3 bg-amber-50 border border-amber-200 rounded-md">
                  <p className="text-sm text-amber-800 mb-2">
                    This phone already has an account. Please log in to complete your order.
                  </p>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setAuthModalOpen(true)}
                    className="text-amber-800 border-amber-300 hover:bg-amber-100"
                  >
                    Login Now
                  </Button>
                </div>
              )}
              <FloatingField id="email" label="Email" value={formData.email} onChange={(value) => updateField('email', value)} onBlur={() => setTouched((prev) => ({ ...prev, email: true }))} error={touched.email ? errors.email : undefined} />

              <div>
                <Label>State / Division *</Label>
                <SearchableSelect
                  value={formData.state}
                  onChange={(value) => updateField('state', value)}
                  options={states.map((state) => ({ code: state.code, name: state.name }))}
                  placeholder={loadingStates ? 'Loading states...' : 'Select state'}
                  disabled={loadingStates}
                  error={touched.state ? errors.state : undefined}
                />
              </div>
              <FloatingField id="thana" label="Thana" value={formData.thana} onChange={(value) => updateField('thana', value)} required error={touched.thana ? errors.thana : undefined} onBlur={() => setTouched((prev) => ({ ...prev, thana: true }))} />
              <FloatingField id="address" label="Address" value={formData.address} onChange={(value) => updateField('address', value)} required error={touched.address ? errors.address : undefined} onBlur={() => setTouched((prev) => ({ ...prev, address: true }))} />

              {!isAuthenticated && (
                <div className="flex items-center gap-2">
                  <Checkbox checked={createAccountChecked} onCheckedChange={(value) => { setCreateAccountChecked(value === true); if (!value) setAccountPassword(''); }} id="createAccount" />
                  <label htmlFor="createAccount" className="text-sm">Create an account</label>
                </div>
              )}

              {!isAuthenticated && createAccountChecked && (
                <div className="space-y-2">
                  <Label htmlFor="accountPassword">Password (optional)</Label>
                  <div className="flex gap-2">
                    <Input id="accountPassword" type="password" value={accountPassword} onChange={(event) => setAccountPassword(event.target.value)} placeholder="Leave empty to auto-generate" className="flex-1" />
                    <Button variant="outline" size="icon" onClick={() => {
                      const randomPassword = `KH${Math.random().toString(36).slice(-10)}${Date.now().toString(36)}`;
                      setAccountPassword(randomPassword);
                      toast.success('Random password generated');
                    }}>
                      <RefreshCw className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <OrderSummary
            items={items}
            subtotal={subtotal}
            shippingCost={shippingCost}
            shippingLoading={shippingLoading}
            couponApplied={couponApplied}
            couponDiscount={couponDiscount}
            grandTotal={grandTotal}
            currencySymbol={currencySymbol}
            couponLoading={couponLoading}
            onApplyCoupon={applyCoupon}
            onRemoveCoupon={removeCoupon}
            onPlaceOrder={handleSubmit}
            isProcessing={isProcessing}
            paymentMethodTitle={selectedPaymentTitle}
          />
        </div>
      </div>

      <AuthModal open={authModalOpen} onOpenChange={setAuthModalOpen} defaultTab={authModalTab} />
    </div>

    {/* Mobile fixed checkout bar */}
    <div className="md:hidden fixed bottom-0 left-0 right-0 z-50 border-t bg-white shadow-[0_-10px_30px_rgba(0,0,0,0.08)]">
      <div className="container mx-auto px-4 py-3 pb-[calc(env(safe-area-inset-bottom)+12px)]">
        <div className="flex items-center gap-4">
          <div className="flex flex-col leading-tight shrink-0">
            <span className="text-xs text-muted-foreground">Total</span>
            <span className="text-base font-semibold text-gray-900">{formattedGrandTotal}</span>
          </div>
          <Button
            className="h-12 flex-1 bg-emerald-700 hover:bg-emerald-800 text-white text-base"
            onClick={handleSubmit}
            disabled={isProcessing}
          >
            {isProcessing ? 'Processing...' : 'Place Order'}
          </Button>
        </div>
      </div>
    </div>
    </>
  );
};

export default CheckoutPage;
