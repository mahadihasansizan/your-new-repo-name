import { WooProduct, WooCategory, WooVariation } from './woocommerce';
import { getSiteUrl, getProductCanonicalUrl, getCategoryCanonicalUrl, stripHtml, getSiteNameSync } from './utils';

/**
 * Generate Product schema with Offer, AggregateRating, and Brand
 */
export const generateProductSchema = (
  product: WooProduct,
  slug: string,
  currency?: string,
  variations?: WooVariation[]
): Record<string, any> => {
  const productImages = product.images.map(img => img.src);
  const price = Number(product.price || product.regular_price || 0);
  const resolvedCurrency = currency?.toUpperCase();
  const descriptionSource =
    product.description ||
    product.short_description ||
    product.product_note ||
    '';
  const cleanDescription = stripHtml(descriptionSource).trim();
  const fallbackProductNote = stripHtml(product.product_note || '').trim();
  const description =
    cleanDescription ||
    fallbackProductNote ||
    `Discover ${product.name} on ${getSiteNameSync()}.`;

  const schema: Record<string, any> = {
    "@context": "https://schema.org/",
    "@type": "Product",
    "name": product.name,
    "image": productImages.length > 0 ? productImages : [],
    ...(description ? { description } : {}),
    "sku": product.sku || undefined,
    "url": getProductCanonicalUrl(slug),
  };

  // Add brand if available
  if (product.brand?.name) {
    schema.brand = {
      "@type": "Brand",
      "name": product.brand.name
    };
  }

  // Add offer (price, availability)
  if (price > 0) {
    schema.offers = {
      "@type": "Offer",
      ...(resolvedCurrency ? { priceCurrency: resolvedCurrency } : {}),
      "price": price.toString(),
      "availability": product.stock_status === 'instock' 
        ? "https://schema.org/InStock" 
        : "https://schema.org/OutOfStock",
      "url": getProductCanonicalUrl(slug),
    };
  }

  const priceValidUntilMeta = product.meta_data?.find((m: any) => m.key === '_kh_price_valid_until' || m.key === 'price_valid_until')?.value;
  if (schema.offers && priceValidUntilMeta) {
    const validDate = new Date(priceValidUntilMeta);
    if (!Number.isNaN(validDate.getTime())) {
      schema.offers.priceValidUntil = validDate.toISOString();
    }
  }

  const shippingDetailsMeta = product.meta_data?.find((m: any) => m.key === '_kh_shipping_details' || m.key === 'shipping_details')?.value;
  const shippingDescription =
    (typeof shippingDetailsMeta === 'string' && shippingDetailsMeta.trim()) ||
    (product.shipping_class ? `Ships via ${product.shipping_class}` : 'Ships within 3 business days');
  const hasReturnPolicy = !!product.meta_data?.some(
    (m: any) =>
      m.key === '_kh_has_return_policy' ||
      m.key === 'has_return_policy' ||
      m.key === 'return_policy'
  );
  if (schema.offers) {
    schema.offers.shippingDetails = {
      "@type": "ShippingDeliveryTime",
      "handlingTime": {
        "@type": "QuantitativeValue",
        "minValue": 0,
        "maxValue": 3,
        "unitCode": "d"
      },
      ...(product.free_delivery ? { "name": "Free delivery" } : {}),
      ...(shippingDescription ? { "description": shippingDescription } : {})
    };
    schema.offers.hasMerchantReturnPolicy = hasReturnPolicy;
  }

  // Add aggregate rating if available
  const ratingAvg = (product as any).meta?._msds_rating_avg || 
    product.meta_data?.find?.((m: any) => m.key === '_msds_rating_avg')?.value;
  const ratingCount = (product as any).meta?._msds_rating_count || 
    product.meta_data?.find?.((m: any) => m.key === '_msds_rating_count')?.value;
  
  if (ratingAvg && ratingCount && parseFloat(ratingCount) > 0) {
    schema.aggregateRating = {
      "@type": "AggregateRating",
      "ratingValue": parseFloat(ratingAvg).toString(),
      "reviewCount": parseInt(ratingCount).toString(),
    };
    schema.review = [
      {
        "@type": "Review",
        "author": {
          "@type": "Person",
          "name": product.name
        },
        "reviewRating": {
          "@type": "Rating",
          "ratingValue": parseFloat(ratingAvg).toString(),
          "bestRating": "5",
          "worstRating": "1"
        },
        "reviewBody": cleanDescription
      }
    ];
  }

  const variationEntries =
    Array.isArray(variations) && variations.length
      ? variations
          .map((variation) => {
            const variationPrice = Number(
              variation.sale_price ||
                variation.price ||
                variation.regular_price ||
                0
            );
            if (!variationPrice) return null;
            const attributeLabel = Array.isArray(variation.attributes)
              ? variation.attributes
                  .map((attribute: any) => {
                    const name = attribute.name || attribute.attribute_name;
                    const option = attribute.option || attribute.value;
                    if (!name || !option) return null;
                    return `${name}: ${option}`;
                  })
                  .filter(Boolean)
                  .join(', ')
              : '';
            const variantTitle = attributeLabel
              ? `${product.name} (${attributeLabel})`
              : variation.description?.trim() || `${product.name} variant`;
            const variantSrc =
              (variation as any)?.image?.src_full ||
              (variation as any)?.image?.src_large ||
              variation.image?.src ||
              '';
            const variantImage = variantSrc ? [variantSrc] : [];
            const variantUrl = `${getProductCanonicalUrl(slug)}?variant=${variation.id}`;

            return {
              "@type": "Product",
              "name": variantTitle,
              "sku": variation.sku || undefined,
              ...(variantImage.length ? { image: variantImage } : {}),
              "url": variantUrl,
              "offers": {
                "@type": "Offer",
                ...(resolvedCurrency ? { priceCurrency: resolvedCurrency } : {}),
                "price": variationPrice.toString(),
                "availability":
                  variation.stock_status === 'instock'
                    ? "https://schema.org/InStock"
                    : "https://schema.org/OutOfStock",
                "url": variantUrl,
              },
            };
          })
          .filter(Boolean)
      : [];

  if (variationEntries.length) {
    schema.hasVariant = variationEntries;
    schema.isVariantOf = {
      "@type": "ProductGroup",
      "name": product.name,
      "url": getProductCanonicalUrl(slug),
    };
  }

  return schema;
};

/**
 * Generate BreadcrumbList schema
 */
export const generateBreadcrumbSchema = (
  items: Array<{ name: string; url: string }>
): Record<string, any> => {
  return {
    "@context": "https://schema.org/",
    "@type": "BreadcrumbList",
    "itemListElement": items.map((item, index) => ({
      "@type": "ListItem",
      "position": index + 1,
      "name": item.name,
      "item": item.url
    }))
  };
};

/**
 * Generate Website schema for homepage
 */
export const generateWebsiteSchema = (): Record<string, any> => {
  const siteUrl = getSiteUrl();
  const siteName = getSiteNameSync();
  return {
    "@context": "https://schema.org/",
    "@type": "Website",
    "name": siteName,
    "url": siteUrl,
    "description": `Your One-Stop Shop - Discover the best products at ${siteName}`,
  };
};

/**
 * Generate Organization schema
 */
export const generateOrganizationSchema = (): Record<string, any> => {
  const siteUrl = getSiteUrl();
  const siteName = getSiteNameSync();
  return {
    "@context": "https://schema.org/",
    "@type": "Organization",
    "name": siteName,
    "url": siteUrl,
    "logo": `${siteUrl}/favicon.ico`,
  };
};

/**
 * Generate CollectionPage schema for category pages
 */
export const generateCollectionPageSchema = (
  category: WooCategory,
  productCount?: number
): Record<string, any> => {
  return {
    "@context": "https://schema.org/",
    "@type": "CollectionPage",
    "name": category.name,
    "url": getCategoryCanonicalUrl(category.slug),
    "description": category.description ? stripHtml(category.description) : undefined,
    "numberOfItems": productCount,
  };
};

export const generateFAQSchema = (faqs: Array<{ question: string; answer: string }>): Record<string, any> => ({
  "@context": "https://schema.org/",
  "@type": "FAQPage",
  "mainEntity": faqs.map((faq) => ({
    "@type": "Question",
    "name": faq.question,
    "acceptedAnswer": {
      "@type": "Answer",
      "text": faq.answer,
    },
  })),
});
