'use client';

import { getSiteName } from '@/lib/tenant-config';

const ContactClient = () => {
  const siteName = getSiteName();
  const contactEmail = 'mychicorabd@gmail.com';
  const hotline = '+880 1787-565805';
  const whatsappNumber = '01981911841';

  const handleWhatsAppClick = () => {
    const whatsappUrl = `https://wa.me/880${whatsappNumber.replace(/^0/, '')}`;
    window.open(whatsappUrl, '_blank');
  };

  return (
    <div className="container mx-auto px-4 py-12 space-y-8">
      <div className="space-y-2 max-w-2xl">
        <p className="text-sm uppercase tracking-[0.4em] text-muted-foreground">Contact</p>
        <h1 className="text-3xl font-bold">Contact Us</h1>
        <p className="text-muted-foreground">
          For any orders, delivery, refunds, or general questions, please reach out to us.
          We will respond quickly.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <div className="rounded-2xl border bg-white p-6 shadow-sm space-y-2 text-sm">
          <p className="font-semibold uppercase tracking-[0.3em] text-muted-foreground">Order Support</p>
          <p className="text-muted-foreground leading-relaxed">
            To check order status, go to My Orders or contact us via the methods below.
          </p>
        </div>
        <div className="rounded-2xl border bg-white p-6 shadow-sm space-y-2 text-sm">
          <p className="font-semibold uppercase tracking-[0.3em] text-muted-foreground">Hotline</p>
          <p className="text-muted-foreground leading-relaxed">{hotline}</p>
          <p className="text-muted-foreground text-xs">Saturday - Thursday 10 AM - 8 PM</p>
        </div>
        <div className="rounded-2xl border bg-white p-6 shadow-sm space-y-2 text-sm">
          <p className="font-semibold uppercase tracking-[0.3em] text-muted-foreground">Email</p>
          <p className="text-muted-foreground leading-relaxed">
            <a href={`mailto:${contactEmail}`} className="text-primary hover:underline">
              {contactEmail}
            </a>
          </p>
        </div>
      </div>

      <div className="rounded-2xl border bg-white p-6 shadow-sm">
        <div className="flex flex-col items-center justify-center space-y-4 text-center">
          <h2 className="text-xl font-semibold">Get in Touch via WhatsApp</h2>
          <p className="text-muted-foreground">
            Click the button below to start a conversation on WhatsApp
          </p>
          <button
            onClick={handleWhatsAppClick}
            className="px-6 py-3 bg-green-500 hover:bg-green-600 text-white rounded-lg font-medium transition-colors"
          >
            Chat on WhatsApp
          </button>
          <p className="text-sm text-muted-foreground">WhatsApp: {whatsappNumber}</p>
        </div>
      </div>
    </div>
  );
};

export default ContactClient;
