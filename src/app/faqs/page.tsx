import type { Metadata } from 'next';
import { getSiteUrl } from '@/lib/utils';
import { getHSEOHeadForRoute, HSEOHeadData } from '@/lib/hseo';
import { generateFAQSchema, generateOrganizationSchema, generateWebsiteSchema } from '@/lib/schema-generator';
import { getSiteName } from '@/lib/tenant-config';
import { normalizeOpenGraphType, normalizeTwitterCard } from '@/lib/metadata-utils';

const faqs = [
  {
    question: 'Are these bags original?',
    answer:
      'Yes! All bags are 100% authentic imported products with premium materials and finishing.',
  },
  {
    question: 'Are these bags the same as shown in the picture?',
    answer:
      'Absolutely. We use original product photos. No filters, no color changes.',
  },
  {
    question: 'How long does delivery take?',
    answer:
      'Inside Dhaka City: 2–3 days Max & Outside Dhaka: 3–5 days Max (If you need Express Delivery Message WhatsApp number **Extra Charge will be added)',
  },
  {
    question: 'What is the delivery charge?',
    answer:
      'Inside Dhaka: 70 Taka & Outside Dhaka: 130 Taka',
  },
];

const buildMetadataFromSeo = (seoData: HSEOHeadData | null): Metadata => {
  const siteUrl = getSiteUrl();
  const title = seoData?.title || `FAQs - ${getSiteName()}`;
  const description =
    seoData?.description || 'Find answers to questions about ordering, delivery, refunds, and accounts.';
  
  // Use OG-specific values if available, otherwise fall back to meta values
  const ogTitle = seoData?.og_title || title;
  const ogDescription = seoData?.og_description || description;
  const twitterTitle = seoData?.twitter_title || ogTitle;
  const twitterDescription = seoData?.twitter_description || ogDescription;

  return {
    title,
    description,
    alternates: { canonical: seoData?.canonical || `${siteUrl}/faqs` },
    robots: seoData?.robots ? {
      index: !seoData.robots.toLowerCase().includes('noindex'),
      follow: !seoData.robots.toLowerCase().includes('nofollow'),
    } : undefined,
    openGraph: {
      title: ogTitle,
      description: ogDescription,
      url: seoData?.og_url || `${siteUrl}/faqs`,
      images: seoData?.og_image ? [{ url: seoData.og_image }] : undefined,
      siteName: seoData?.og_site_name || getSiteName(),
      type: normalizeOpenGraphType(seoData?.og_type) ?? 'website',
    },
    twitter: {
      card: normalizeTwitterCard(seoData?.twitter_card) ?? 'summary_large_image',
      title: twitterTitle,
      description: twitterDescription,
      images: seoData?.twitter_image || seoData?.og_image,
    },
  };
};

export async function generateMetadata(): Promise<Metadata> {
  const seoData = await getHSEOHeadForRoute('/faqs');
  return buildMetadataFromSeo(seoData);
}

const FaqPage = async () => {
  const seoData = await getHSEOHeadForRoute('/faqs');
  const structuredData = [
    generateFAQSchema(faqs),
    generateOrganizationSchema(),
    generateWebsiteSchema(),
    ...(seoData?.json_ld ?? []),
  ];

  return (
    <>
      <div className="container mx-auto px-4 py-10 max-w-4xl space-y-6">
        <div>
          <p className="text-sm uppercase tracking-[0.4em] text-muted-foreground">FAQ</p>
          <h1 className="text-3xl font-bold mt-2">Frequently Asked Questions</h1>
          <p className="text-muted-foreground">
            For more information you can contact our WhatsApp number{' '}
            <a href="https://wa.me/8801981911841" className="text-primary hover:underline font-medium">
              +880 1981-911841
            </a>
          </p>
        </div>
        <div className="grid gap-4">
          {faqs.map((faq, index) => (
            <div key={faq.question} className="rounded-2xl border border-border bg-background p-5 space-y-2">
              <p className="text-lg font-semibold">Q-{index + 1} {faq.question}</p>
              <p className="text-sm text-muted-foreground">A-{index + 1} {faq.answer}</p>
            </div>
          ))}
        </div>
      </div>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />
    </>
  );
};

export default FaqPage;
