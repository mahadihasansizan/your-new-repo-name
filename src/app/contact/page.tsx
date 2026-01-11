import ContactClient from './ContactClient';
import type { Metadata } from 'next';
import { getSiteName } from '@/lib/tenant-config';
import { getSiteUrl } from '@/lib/utils';
import { getHSEOHeadForRoute, HSEOHeadData } from '@/lib/hseo';
import { normalizeOpenGraphType, normalizeTwitterCard } from '@/lib/metadata-utils';

const buildMetadataFromSeo = (seoData: HSEOHeadData | null): Metadata => {
  const siteUrl = getSiteUrl();
  const title = seoData?.title || `Contact - ${getSiteName()}`;
  const description =
    seoData?.description || `Reach out to ${getSiteName()} for personalized support.`;
  
  // Use OG-specific values if available, otherwise fall back to meta values
  const ogTitle = seoData?.og_title || title;
  const ogDescription = seoData?.og_description || description;
  const twitterTitle = seoData?.twitter_title || ogTitle;
  const twitterDescription = seoData?.twitter_description || ogDescription;

  return {
    title,
    description,
    alternates: { canonical: seoData?.canonical || `${siteUrl}/contact` },
    robots: seoData?.robots ? {
      index: !seoData.robots.toLowerCase().includes('noindex'),
      follow: !seoData.robots.toLowerCase().includes('nofollow'),
    } : undefined,
    openGraph: {
      title: ogTitle,
      description: ogDescription,
      url: seoData?.og_url || `${siteUrl}/contact`,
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
  const seoData = await getHSEOHeadForRoute('/contact');
  return buildMetadataFromSeo(seoData);
}

const ContactPage = async () => {
  const seoData = await getHSEOHeadForRoute('/contact');

  return (
    <>
      <ContactClient />
      {seoData?.json_ld && Array.isArray(seoData.json_ld) && seoData.json_ld.length > 0 && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(seoData.json_ld) }}
        />
      )}
    </>
  );
};

export default ContactPage;
