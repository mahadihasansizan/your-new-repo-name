import type { Metadata } from "next";
import { Archivo, Tiro_Bangla, Quattrocento_Sans } from "next/font/google";
import Script from "next/script";
import Providers from "./providers";
import "./globals.css";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import GlobalLoader from "@/components/GlobalLoader";
import ScrollToTop from "@/components/layout/ScrollToTop";
import OffCanvasCart from "@/components/cart/OffCanvasCart";
import MobileBottomMenu from "@/components/mobile/MobileBottomMenu";
import NativeBrowserBar from "@/components/native/NativeBrowserBar";
import CapacitorBridge from "@/components/native/CapacitorBridge";
import NextTopLoader from 'nextjs-toploader';
import { FACEBOOK_PIXEL_ID } from "@/lib/config";

const archivo = Archivo({
  variable: "--font-archivo",
  subsets: ["latin"],
  display: "swap",
  preload: true,
  weight: ["400", "500", "600", "700"],
});

const tiroBangla = Tiro_Bangla({
  variable: "--font-tiro-bangla",
  subsets: ["bengali"],
  display: "swap",
  preload: false,
  weight: ["400"],
});

const quattrocentoSans = Quattrocento_Sans({
  variable: "--font-quattrocento-sans",
  subsets: ["latin"],
  display: "swap",
  preload: true,
  weight: ["400", "700"],
});

export const metadata: Metadata = {
  title: "Mychicora ",
  description: "Explore premium products from our Store.",
  icons: {
    icon: [
      { url: "/favicon.png", type: "image/png" },
    ],
    shortcut: "/favicon.png",
    apple: "/favicon.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${archivo.variable} ${tiroBangla.variable} ${quattrocentoSans.variable}`}
    >
      <body
        className="antialiased bg-background text-foreground"
        suppressHydrationWarning
      >
        {/* Facebook Pixel */}
        {FACEBOOK_PIXEL_ID && (
          <>
            <Script
              id="facebook-pixel"
              strategy="afterInteractive"
              dangerouslySetInnerHTML={{
                __html: `
                  !function(f,b,e,v,n,t,s)
                  {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
                  n.callMethod.apply(n,arguments):n.queue.push(arguments)};
                  if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
                  n.queue=[];t=b.createElement(e);t.async=!0;
                  t.src=v;s=b.getElementsByTagName(e)[0];
                  s.parentNode.insertBefore(t,s)}(window, document,'script',
                  'https://connect.facebook.net/en_US/fbevents.js');
                  fbq('init', '${FACEBOOK_PIXEL_ID}');
                  fbq('track', 'PageView');
                `,
              }}
            />
            <noscript>
              <img
                height="1"
                width="1"
                style={{ display: 'none' }}
                src={`https://www.facebook.com/tr?id=${FACEBOOK_PIXEL_ID}&ev=PageView&noscript=1`}
                alt=""
              />
            </noscript>
          </>
        )}
        <NextTopLoader
          color="#22c55e"
          initialPosition={0.08}
          crawlSpeed={200}
          height={3}
          crawl={true}
          showSpinner={false}
          easing="ease"
          speed={200}
          shadow="0 0 10px #22c55e,0 0 5px #22c55e"
        />
        <Providers>
          <CapacitorBridge>
            <GlobalLoader>
              <NativeBrowserBar />
              <Header />
              <ScrollToTop />
              <main className="min-h-screen">
                {children}
              </main>
              <Footer />
              <OffCanvasCart />
              <MobileBottomMenu />
            </GlobalLoader>
          </CapacitorBridge>
        </Providers>
      </body>
    </html>
  );
}
