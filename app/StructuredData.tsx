import { businessPhone, googleMapsUrl } from "./lib/businessContact";

const organizationSchema = {
  "@context": "https://schema.org",
  "@type": "Organization",
  "@id": "https://iboren.se/#organization",
  name: "Iboren",
  url: "https://iboren.se/",
  email: "hej@iboren.se",
  telephone: businessPhone.href.slice(4),
  sameAs: [googleMapsUrl],
  logo: "https://iboren.se/logo.svg",
  image: "https://iboren.se/og-image.png",
  description: "Iboren erbjuder städtjänster i Södertälje och Stockholm samt utveckling av webbplatser för privatpersoner och företag.",
  areaServed: [
    { "@type": "City", name: "Södertälje" },
    { "@type": "City", name: "Stockholm" }
  ],
  hasOfferCatalog: { "@id": "https://iboren.se/#services" }
};

const websiteSchema = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  "@id": "https://iboren.se/#website",
  name: "Iboren",
  url: "https://iboren.se/",
  inLanguage: ["sv", "en"],
  publisher: { "@id": "https://iboren.se/#organization" }
};

const serviceCatalogSchema = {
  "@context": "https://schema.org",
  "@type": "OfferCatalog",
  "@id": "https://iboren.se/#services",
  name: "Iboren tjänster",
  itemListElement: [
    {
      "@type": "Offer",
      itemOffered: {
        "@type": "Service",
        name: "Webbutveckling",
        url: "https://iboren.se/webbutveckling",
        provider: { "@id": "https://iboren.se/#organization" }
      }
    },
    {
      "@type": "Offer",
      itemOffered: {
        "@type": "Service",
        name: "Hemstädning",
        areaServed: ["Södertälje", "Stockholm"],
        provider: { "@id": "https://iboren.se/#organization" }
      }
    },
    {
      "@type": "Offer",
      itemOffered: {
        "@type": "Service",
        name: "Flyttstädning",
        areaServed: ["Södertälje", "Stockholm"],
        provider: { "@id": "https://iboren.se/#organization" }
      }
    },
    {
      "@type": "Offer",
      itemOffered: {
        "@type": "Service",
        name: "Kontorsstädning",
        areaServed: ["Södertälje", "Stockholm"],
        provider: { "@id": "https://iboren.se/#organization" }
      }
    },
    {
      "@type": "Offer",
      itemOffered: {
        "@type": "Service",
        name: "Fönsterputs",
        areaServed: ["Södertälje", "Stockholm"],
        provider: { "@id": "https://iboren.se/#organization" }
      }
    }
  ]
};

export default function StructuredData() {
  const graph = {
    "@context": "https://schema.org",
    "@graph": [organizationSchema, websiteSchema, serviceCatalogSchema]
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(graph).replace(/</g, "\\u003c") }}
    />
  );
}
