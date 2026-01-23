'use client';

import Image from 'next/image';
import React, { useState, useEffect, useRef } from 'react'; // Removed Suspense as it's no longer needed
import Link from 'next/link';
import { Instagram, Mail, Phone, MapPin } from 'lucide-react';
import { getCategories, WooCategory } from '@/lib/woocommerce'; // Added import for fetching categories
import { decodeHtmlEntities } from '@/lib/utils';
import { toast } from 'sonner'; // Added for thank you popup
import { WP_BASE_URL } from '@/lib/config';
import { Capacitor } from '@capacitor/core';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { getContactEmail, getSocialUrls } from '@/lib/tenant-config';

if (typeof window !== 'undefined') {
  gsap.registerPlugin(ScrollTrigger);
}

const Footer = () => {
  const currentYear = new Date().getFullYear();
  const [categories, setCategories] = useState<WooCategory[]>([]);
  const [loadingCategories, setLoadingCategories] = useState(true);
  const [phone, setPhone] = useState(''); // State for phone input
  const [isSubmitting, setIsSubmitting] = useState(false); // State for submission loading
  const footerRef = useRef<HTMLElement>(null);

  // Animate footer on scroll into view
  useEffect(() => {
    if (!footerRef.current) return;

    gsap.fromTo(
      footerRef.current,
      { opacity: 0, y: 50 },
      {
        opacity: 1,
        y: 0,
        duration: 1,
        ease: 'power3.out',
        scrollTrigger: {
          trigger: footerRef.current,
          start: 'top 90%',
          toggleActions: 'play none none reverse',
        },
      }
    );
  }, []);

  // Fetch categories on component mount
  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const fetchedCategories = await getCategories();
        setCategories(fetchedCategories);
      } catch (error) {
        console.error('Failed to fetch categories:', error);
        // Fallback to empty array if fetch fails
      } finally {
        setLoadingCategories(false);
      }
    };
    fetchCategories();
  }, []);

  // Handle phone subscription submission
  const handlePhoneSubscription = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!phone.trim()) {
      toast.error('Please enter a valid phone number.');
      return;
    }
    // Basic phone validation (adjust regex as needed for Bangladesh numbers)
    const phoneRegex = /^(\+880|880|0)?[1-9]\d{8,9}$/;
    if (!phoneRegex.test(phone)) {
      toast.error('Please enter a valid phone number (e.g., +8801234567890).');
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await fetch(`${WP_BASE_URL}/wp-json/kitchenhero/v1/phone-subscription`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ phone }),
      });
      if (response.ok) {
        toast.success('Thank you for subscribing! We\'ll keep you updated.');
        setPhone(''); // Clear input
      } else {
        toast.error('Failed to subscribe. Please try again.');
      }
    } catch (error) {
      console.error('Subscription error:', error);
      toast.error('An error occurred. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const isNative = Capacitor.isNativePlatform();
  return (
    <footer ref={footerRef} className={`bg-white border-t border-border min-h-[400px] ${isNative ? 'safe-area-bottom safe-area-x' : ''}`} style={{ contain: 'layout style paint' }}>
  <div className="container mx-auto px-4 py-4 text-left">
        {/* Main Footer Content */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {/* Company Info */}
          <div className="space-y-4">
            <Link href="/" className="flex items-center">
              <Image
                src="http://backend.mychicora.xyz/wp-content/uploads/2025/12/mychicora-logo.png"
                alt="Logo"
                className="w-40"
                width={160}
                height={40}
                loading="lazy"
                unoptimized
              />
            </Link>
            <p className="text-muted-foreground text-sm">
            A cozy corner of elegance, joy & moments of style.
            </p>
            <div className="space-y-2 text-sm">
              <p className="text-muted-foreground flex items-center">
                <Mail className="w-4 h-4 mr-2" aria-label="Email" />
                {getContactEmail()}
              </p>
              <p className="text-muted-foreground flex items-center">
                <Phone className="w-4 h-4 mr-2" aria-label="Phone" />
                <a
                  href="https://wa.me/8801787565805"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-primary transition-colors"
                >
                  Hotline +880 1787-565805
                </a>
              </p>
              <p className="text-muted-foreground flex items-center">
                <MapPin className="w-4 h-4 mr-2" aria-label="Location" />
                Dhaka, Bangladesh
              </p>
            </div>
          </div>

          {/* Quick Links */}
          <div className="space-y-4">
            <h4 className="text-md font-semibold text-foreground">Quick Links</h4>
            <ul className="space-y-2 text-sm">
              <li>
                <Link 
                  href="/" 
                  className="text-muted-foreground hover:text-primary transition-colors"
                >
                  Home
                </Link>
              </li>
              <li>
                <Link 
                  href="/all-products" 
                  className="text-muted-foreground hover:text-primary transition-colors"
                >
                  All Products
                </Link>
              </li>
              <li>
                <Link 
                  href="/categories" 
                  className="text-muted-foreground hover:text-primary transition-colors"
                >
                  Categories
                </Link>
              </li>
              <li>
                <Link 
                  href="/faqs" 
                  className="text-muted-foreground hover:text-primary transition-colors"
                >
                  FAQ
                </Link>
              </li>
              <li>
                <Link 
                  href="/contact" 
                  className="text-muted-foreground hover:text-primary transition-colors"
                >
                  Contact Us
                </Link>
              </li>
            </ul>
          </div>

          {/* Categories (Fetched from Backend) */}
          <div className="space-y-4">
            <h4 className="text-md font-semibold text-foreground">Categories</h4>
            <ul className="space-y-2 text-sm">
              <li>
                  <Link 
                    href="/categories" 
                  className="text-muted-foreground hover:text-primary transition-colors"
                >
                  All Categories
                </Link>
              </li>
              {loadingCategories ? (
                <li className="text-muted-foreground">Loading categories...</li>
              ) : (
                categories.map((category) => (
                  <li key={category.id}>
                    <Link 
                      href={`/all-products?category=${category.slug}`} 
                      className="text-muted-foreground hover:text-primary transition-colors"
                    >
                      {decodeHtmlEntities(category.name)}
                    </Link>
                  </li>
                ))
              )}
            </ul>
          </div>

          {/* Phone Subscription */}
          <div className="space-y-4">
            <h4 className="text-md font-semibold text-foreground">Stay Updated</h4>
            <p className="text-muted-foreground text-sm">
              Subscribe with your phone to get special offers, new arrivals, and kitchen essentials!
            </p>
            <form onSubmit={handlePhoneSubscription} className="space-y-4">
              <input
                type="tel"
                placeholder="Phone number (e.g., +8801234567)"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full px-3 py-2 border border-border rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                required
              />
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full bg-primary text-white font-medium py-2 px-4 rounded-md text-sm hover:bg-primary-dark transition disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isSubmitting ? 'Subscribing...' : 'Subscribe'}
              </button>
            </form>

            {/* Social Media Links */}
            <div className="pt-4">
              <p className="text-muted-foreground text-sm mb-3">Follow us on social media:</p>
              <div className="flex items-center gap-4">
                <a
                  href="https://tiktok.com/@mychicora"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-muted-foreground hover:text-primary transition-colors"
                  aria-label="Follow us on TikTok"
                >
                  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z"/>
                  </svg>
                </a>
                <a
                  href="https://threads.com/@mychicora"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-muted-foreground hover:text-primary transition-colors"
                  aria-label="Follow us on Threads"
                >
                  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M12.186 8.302c.225-.01.443-.03.663-.03 2.42 0 4.8.804 6.72 2.298l.002-2.862A10.7 10.7 0 0 0 12.848 4.5c-3.64 0-6.897 2.053-8.526 5.032-1.56 2.877-1.56 6.388 0 9.265C5.425 21.787 8.682 23.84 12.322 23.84c3.24 0 6.216-1.59 8.064-4.218a11.25 11.25 0 0 0 2.01-6.469c0-1.55-.32-3.05-.95-4.47l-.002 2.82a8.18 8.18 0 0 1-6.723-2.3 8.2 8.2 0 0 1-1.92-3.91zm-.364 5.53a3.2 3.2 0 0 0-3.195 3.196 3.2 3.2 0 0 0 3.195 3.195 3.2 3.2 0 0 0 3.196-3.195 3.2 3.2 0 0 0-3.196-3.196z"/>
                  </svg>
                </a>
                <a
                  href="https://instagram.com/mychicora"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-muted-foreground hover:text-primary transition-colors"
                  aria-label="Follow us on Instagram"
                >
                  <Instagram className="w-5 h-5" />
                </a>
                <a
                  href="https://youtube.com/@mychicora"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-muted-foreground hover:text-primary transition-colors"
                  aria-label="Follow us on YouTube"
                >
                  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/>
                  </svg>
                </a>
              </div>
            </div>
          </div>
        </div>

        {/* Copyright Section */}
        <div className="border-t border-border mt-8 pt-8 text-center">
          <p className="text-muted-foreground text-sm">
            © {currentYear} kitchenhero. All rights reserved. | Designed with ❤️ by <a href="https://msdigitalsolution.com/" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">msdigitalsolution.</a>
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
