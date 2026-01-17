import type { Metadata } from "next";
import { Archivo, Tiro_Bangla, Quattrocento_Sans } from "next/font/google";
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
