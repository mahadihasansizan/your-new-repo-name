# Kitchen Hero - Mobile App Build Guide

This guide explains how to build the Kitchen Hero native mobile apps for Android and iOS using Capacitor.

## Prerequisites

### Required Software
- **Node.js 22+** (Capacitor 8.x requires Node.js >= 22.0.0)
- **Android Studio** (for Android builds)
- **Xcode 15+** (for iOS builds, macOS only)
- **CocoaPods** (for iOS, install via `sudo gem install cocoapods`)

### Environment Setup
1. Clone this repository to your local machine
2. Install dependencies: `npm install`
3. Copy `.env.example` to `.env` and configure environment variables

## Architecture

This app uses **Capacitor with a live server** approach rather than static export. This is because:
- The app has dynamic routes (`/product/[slug]`, `/categories/[slug]`, etc.)
- The app requires server-side rendering for SEO and dynamic content
- Live reload enables faster development

The mobile app connects to your deployed web server URL, providing the same experience as the web with native mobile capabilities.

## Quick Start

### 1. Initialize Native Platforms (First Time Only)
```bash
npm run cap:init
```
This creates both `android/` and `ios/` directories.

### 2. Configure Server URL
Edit `capacitor.config.ts` and set your production server URL:
```typescript
server: {
  url: 'https://your-deployed-app-url.replit.app',
  // ...
}
```

Or set via environment variable before running Capacitor commands:
```bash
export CAPACITOR_SERVER_URL=https://your-deployed-app-url.replit.app
```

### 3. Build and Run

**Android:**
```bash
npm run cap:android
```
This syncs the project and opens Android Studio.

**iOS:**
```bash
npm run cap:ios
```
This syncs the project and opens Xcode.

## Development Workflow

### Local Development with Live Reload
1. Start your Next.js dev server locally:
   ```bash
   npm run dev
   ```

2. Find your local IP address:
   ```bash
   # macOS/Linux
   ifconfig | grep "inet " | grep -v 127.0.0.1
   
   # Windows
   ipconfig
   ```

3. Update `capacitor.config.ts`:
   ```typescript
   server: {
     url: 'http://YOUR_LOCAL_IP:5000',
     cleartext: true,
     // ...
   }
   ```

4. Sync and run:
   ```bash
   npm run cap:android  # or cap:ios
   ```

### Production Build
1. Deploy your Next.js app (via Replit or your hosting provider)
2. Update `capacitor.config.ts` with your production URL
3. Build release versions in Android Studio / Xcode

## Android Build

### Debug Build
1. Open Android Studio: `npm run cap:android`
2. Wait for Gradle sync
3. Click **Run** or press Shift+F10
4. Select device/emulator

### Release APK/AAB
1. In Android Studio: **Build > Generate Signed Bundle / APK**
2. Create or select a keystore
3. Choose release build variant
4. Sign and build

### Android Configuration Files
- `android/app/src/main/AndroidManifest.xml` - Permissions
- `android/app/build.gradle` - Build settings
- `android/app/src/main/res/` - Icons and splash screens

### Required Permissions (Pre-configured)
```xml
<uses-permission android:name="android.permission.INTERNET" />
<uses-permission android:name="android.permission.ACCESS_NETWORK_STATE" />
```

## iOS Build

### Simulator Build
1. Open Xcode: `npm run cap:ios`
2. Select a simulator
3. Press Cmd+R to run

### Device/App Store Build
1. Open Xcode: `npm run cap:ios`
2. Configure signing (Team, Bundle ID)
3. **Product > Archive**
4. Distribute via App Store Connect

### iOS Configuration Files
- `ios/App/App/Info.plist` - App settings
- `ios/App/App/Assets.xcassets/` - Icons and splash screens

## Native Features Included

| Feature | Description |
|---------|-------------|
| Splash Screen | Native splash with spinner, auto-hides after app loads |
| Status Bar | Styled to match app theme (#2F855A) |
| Keyboard | Adjusts view when keyboard appears |
| Network | Monitors connectivity, shows offline banner |
| Back Button | Android hardware back button support |
| Haptics | Native haptic feedback (ready to use) |

## Capacitor Plugins

These plugins are pre-installed and configured:
- `@capacitor/app` - App lifecycle, back button
- `@capacitor/splash-screen` - Splash screen control
- `@capacitor/status-bar` - Status bar styling
- `@capacitor/keyboard` - Keyboard behavior
- `@capacitor/network` - Network status
- `@capacitor/haptics` - Haptic feedback

## App Icons and Splash Screens

### Generate Assets Automatically
```bash
npx @capacitor/assets generate --iconBackgroundColor '#2F855A' --splashBackgroundColor '#2F855A'
```

### Manual Asset Placement
- **Android**: `android/app/src/main/res/mipmap-*/` (icons) and `drawable-*/` (splash)
- **iOS**: `ios/App/App/Assets.xcassets/`

### Recommended Source Sizes
- **App Icon**: 1024x1024 PNG (no transparency for iOS)
- **Splash**: 2732x2732 PNG (centered logo, solid background)

## Environment Variables

Copy these to your local `.env` file:
```env
NEXT_PUBLIC_SITE_URL=https://your-site.com
NEXT_PUBLIC_WORDPRESS_BASE_URL=https://your-wordpress.com
NEXT_PUBLIC_WP_PROXY_BASE_URL=https://your-wordpress.com/wp-json
NEXT_PUBLIC_WP_ORDER_PROXY_URL=https://your-order-api.com
NEXT_PUBLIC_WP_ORDER_PROXY_SECRET=your-secret
NEXT_PUBLIC_WC_API_URL=https://your-wordpress.com/wp-json/wc/v3
NEXT_PUBLIC_WC_CONSUMER_KEY=ck_xxxxx
NEXT_PUBLIC_WC_CONSUMER_SECRET=cs_xxxxx
```

## Troubleshooting

### Common Issues

**"Capacitor CLI requires NodeJS >=22.0.0"**
- Update Node.js to version 22 or later
- Use nvm: `nvm install 22 && nvm use 22`

**White screen in app**
- Check server URL is correct and accessible
- Verify the web server is running
- Check Android Studio / Xcode console for errors

**Network requests failing**
- Ensure `allowNavigation` includes your API domains
- For HTTP (non-HTTPS), set `cleartext: true`
- Check `AndroidManifest.xml` has INTERNET permission

**Build fails after updates**
```bash
# Clean Android
cd android && ./gradlew clean && cd ..

# Clean iOS
cd ios/App && pod deintegrate && pod install && cd ../..

# Full reset
rm -rf android ios node_modules
npm install
npm run cap:init
```

## Project Structure

```
├── android/                 # Android Studio project (generated)
├── ios/                     # Xcode project (generated)
├── public/                  # Static assets (Capacitor webDir fallback)
├── src/
│   └── components/
│       └── native/
│           └── CapacitorBridge.tsx  # Native plugin initialization
├── capacitor.config.ts      # Capacitor configuration
├── MOBILE_BUILD.md          # This file
└── replit.md                # Project documentation
```

## Release Checklist

- [ ] Update app version in `capacitor.config.ts`
- [ ] Set production server URL
- [ ] Generate proper app icons and splash screens
- [ ] Configure signing (keystore/provisioning profiles)
- [ ] Test on real devices
- [ ] Remove debug flags (`webContentsDebuggingEnabled: false`)
- [ ] Build signed release APK/AAB and IPA
