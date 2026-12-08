import type { Metadata } from "next";

const siteOrigin = "https://iboren.se";
const socialImage = "/og-image.png";

const languagePairs = [
  ["/", "/en"],
  ["/priser", "/en/prices"],
  ["/tjanster", "/en/services"],
  ["/webbutveckling", "/en/website-development"],
  ["/tjanster/hemstadning", "/en/home-cleaning"],
  ["/tjanster/flyttstadning", "/en/move-out-cleaning"],
  ["/tjanster/kontorsstadning", "/en/office-cleaning"],
  ["/tjanster/fonsterputs", "/en/window-cleaning"],
  ["/tjanster/storstadning", "/en/deep-cleaning"],
  ["/tjanster/byggstadning", "/en/construction-cleaning"],
  ["/tjanster/visningsstadning", "/en/viewing-cleaning"],
  ["/stadning-sodertalje", "/en/cleaning-sodertalje"],
  ["/stadning-stockholm", "/en/cleaning-stockholm"],
  ["/hemstadning-sodertalje", "/en/home-cleaning-sodertalje"],
  ["/flyttstadning-sodertalje", "/en/move-out-cleaning-sodertalje"],
  ["/fonsterputs-sodertalje", "/en/window-cleaning-sodertalje"],
  ["/kontorsstadning-sodertalje", "/en/office-cleaning-sodertalje"],
  ["/hemstadning-stockholm", "/en/home-cleaning-stockholm"],
  ["/flyttstadning-stockholm", "/en/move-out-cleaning-stockholm"],
  ["/fonsterputs-stockholm", "/en/window-cleaning-stockholm"],
  ["/kontorsstadning-stockholm", "/en/office-cleaning-stockholm"],
  ["/om-oss", "/en/about"],
  ["/jobba-hos-oss", "/en/jobs"],
  ["/boka-utan-konto", "/en/boka-utan-konto"],
  ["/kontakt", "/en/contact"],
  ["/blogg", "/en/blog"],
  ["/blogg/vad-kostar-hemstadning", "/en/blog/home-cleaning-prices"],
  ["/blogg/rut-avdrag-stadning", "/en/blog/rut-deduction-cleaning"],
  ["/blogg/checklista-infor-flytt", "/en/blog/move-out-checklist"],
  ["/privacy", "/en/privacy"],
  ["/terms", "/en/terms"],
] as const;

export function getLanguagePaths(path: string) {
  const pair = languagePairs.find(([swedish, english]) => path === swedish || path === english);
  return pair ? { sv: pair[0], en: pair[1] } : undefined;
}

export function publicAnalyticsPath(value: unknown) {
  if (typeof value !== "string" || !value.startsWith("/") || value.startsWith("//")) return null;
  const path = value.replace(/\/+$/, "") || "/";
  return getLanguagePaths(path) ? path : null;
}

export function getPageAlternates(path: string) {
  const paths = getLanguagePaths(path);

  return {
    canonical: new URL(path, siteOrigin).href,
    ...(paths && {
      languages: {
        sv: new URL(paths.sv, siteOrigin).href,
        en: new URL(paths.en, siteOrigin).href,
        "x-default": new URL(paths.sv, siteOrigin).href
      }
    })
  };
}

export function publicPageMetadata(path: string, metadata: Metadata): Metadata {
  const alternates = getPageAlternates(path);
  const english = path === "/en" || path.startsWith("/en/");
  const title = typeof metadata.title === "string" ? metadata.title : undefined;
  const description = metadata.description ?? undefined;

  return {
    ...metadata,
    alternates,
    openGraph: {
      type: "website",
      siteName: "Iboren",
      ...metadata.openGraph,
      title: metadata.openGraph?.title ?? title,
      description: metadata.openGraph?.description ?? description,
      url: alternates.canonical,
      locale: english ? "en_GB" : "sv_SE",
      images: metadata.openGraph?.images ?? [{ url: socialImage, width: 1200, height: 630, alt: "Iboren" }]
    },
    twitter: {
      card: "summary_large_image",
      ...metadata.twitter,
      title: metadata.twitter?.title ?? title,
      description: metadata.twitter?.description ?? description,
      images: metadata.twitter?.images ?? [socialImage]
    }
  };
}
