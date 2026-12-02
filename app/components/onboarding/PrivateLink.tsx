import type { ReactNode } from "react";

export default function PrivateLink({ href, className, children }: { href: string; className?: string; children: ReactNode }) {
  // Start a new document so the personnel page's CSP applies before it collects any data.
  // eslint-disable-next-line @next/next/no-html-link-for-pages
  return <a href={href} className={className}>{children}</a>;
}
