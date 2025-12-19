# Kitchen Hero E-Commerce App

## Overview
This is a Next.js 16 e-commerce application that connects to a WordPress/WooCommerce backend. The app uses Capacitor for native mobile app capabilities.

## Project Structure
```
src/
├── app/           # Next.js app router pages
├── components/    # React components
│   ├── auth/      # Authentication components
│   ├── cart/      # Shopping cart
│   ├── checkout/  # Checkout flow
│   ├── home/      # Homepage sections
│   ├── layout/    # Header, Footer, ScrollToTop
│   ├── mobile/    # Mobile-specific components
│   ├── native/    # Capacitor/native components
│   ├── product/   # Product display
│   ├── seo/       # SEO components
│   └── ui/        # Reusable UI components (shadcn/ui)
├── context/       # React contexts (Auth, Cart, Wishlist)
├── hooks/         # Custom React hooks
├── lib/           # Utility functions and config
├── services/      # API services
├── ssr/           # Server-side rendering utilities
└── store/         # Zustand stores
```

## Tech Stack
- **Framework**: Next.js 16 with App Router
- **Styling**: Tailwind CSS + shadcn/ui components
- **State Management**: Zustand, React Context
- **API Client**: Axios
- **Data Fetching**: TanStack React Query
- **Animations**: GSAP
- **Forms**: React Hook Form + Zod validation
- **Mobile**: Capacitor (iOS/Android)

## Environment Variables
The following environment variables are configured:
- `NEXT_PUBLIC_SITE_URL` - Main site URL
- `NEXT_PUBLIC_WORDPRESS_BASE_URL` - WordPress backend URL
- `NEXT_PUBLIC_WP_PROXY_BASE_URL` - Headless proxy endpoint
- `NEXT_PUBLIC_WP_ORDER_PROXY_URL` - Order creation endpoint
- `NEXT_PUBLIC_WP_ORDER_PROXY_SECRET` - Order API secret
- `NEXT_PUBLIC_WC_API_URL` - WooCommerce REST API
- `NEXT_PUBLIC_WC_CONSUMER_KEY` - WooCommerce API key
- `NEXT_PUBLIC_WC_CONSUMER_SECRET` - WooCommerce API secret

## Development
The app runs on port 5000 and is configured for Replit's proxy environment.

```bash
npm run dev    # Start development server
npm run build  # Build for production
npm run start  # Start production server
```

## Deployment
Configured for autoscale deployment with:
- Build: `npm run build`
- Run: `npm run start`

## Mobile App (Capacitor)

The app uses Capacitor with a **live server** approach for native mobile builds. This connects the mobile app to your deployed web server, enabling dynamic routes and SSR while providing native mobile capabilities.

See `MOBILE_BUILD.md` for detailed instructions.

### Quick Start (Local Machine)
```bash
# Requires Node.js 22+, Android Studio, and/or Xcode
npm run cap:init          # Initialize native platforms (first time)

# Configure server URL in capacitor.config.ts, then:
npm run cap:android       # Sync and open in Android Studio
npm run cap:ios           # Sync and open in Xcode
```

### Native Features (via CapacitorBridge)
- Splash screen with spinner (auto-hides after load)
- Status bar customization (themed to match app)
- Keyboard handling (view adjusts automatically)
- Network connectivity monitoring (offline banner)
- Back button handling (Android)
- Haptic feedback ready

### Key Files
- `capacitor.config.ts` - Capacitor configuration (set server URL here)
- `src/components/native/CapacitorBridge.tsx` - Native plugin initialization
- `MOBILE_BUILD.md` - Detailed build guide

## Recent Changes
- **Dec 16, 2025**: Optimized WooCommerce proxy API layer
  - Refactored `proxyRequest` to pre-compute headers and reduce object allocations
  - Extracted `fetchProductsWithHeaders` helper to reduce code duplication
  - Simplified `getProductsWithMeta` from 100+ lines to ~30 lines
  - Removed unused legacy axios imports and constants
  - Added centralized constants for PROXY_URL and REQUEST_TIMEOUT

- **Dec 16, 2025**: Optimized /products page performance
  - Added React `cache()` to dedupe API calls between generateMetadata and page component
  - Parallelized fetching of categories and SEO data with Promise.all
  - Added priority loading (`priority={true}`) to first 6 product images to fix LCP lazy-loading warning
  - Improved fallback behavior for invalid category slugs (gracefully returns all products)

- **Dec 16, 2025**: Complete Capacitor setup for native mobile apps
  - Created CapacitorBridge component for native plugin initialization
  - Added splash screen, status bar, keyboard, and network plugin support
  - Updated capacitor.config.ts with production-ready settings
  - Added build scripts for Android and iOS
  - Created comprehensive MOBILE_BUILD.md documentation

- **Dec 16, 2025**: Fixed cart hydration flicker issue
  - Added hydration state handling to checkout page and cart page
  - Prevents "Your cart is empty" message from flashing during page navigation
  - Shows loading state until cart store is properly hydrated from localStorage

- **Dec 16, 2025**: Migrated to Replit environment
  - Updated port from 3001 to 5000
  - Configured allowedDevOrigins for Replit proxy
  - Set up environment variables
  - Configured deployment settings
