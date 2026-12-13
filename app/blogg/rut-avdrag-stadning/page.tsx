import { publicPageMetadata } from "../../lib/siteMetadata";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = publicPageMetadata("/blogg/rut-avdrag-stadning", {
  title: "RUT-avdrag för städning – Iboren",
  description: "Kort guide om RUT-avdrag för städning och hur det påverkar priset.",
});

export default function Page() {
  return (
    <main className="iboren-page-dark min-h-screen">
      <article className="luxe-container max-w-4xl py-24">
        <Link href="/blogg" className="iboren-gold-accent mb-10 inline-flex text-sm font-bold">← Städguide</Link>
        <p className="eyebrow">RUT-avdrag</p>
        <h1 className="display mt-4 text-4xl font-bold leading-tight text-porcelain sm:text-6xl">RUT-avdrag för städning</h1>
        <p className="iboren-text-muted-dark mt-7 text-lg leading-8">RUT-avdrag kan normalt användas för hushållsnära tjänster som hemstädning och vissa tillval när villkoren är uppfyllda.</p>
        <section className="mt-10 grid gap-5">
          <div className="iboren-card-glass iboren-card-glass-hover rounded-[2rem] p-6"><h2 className="iboren-gold-accent display text-3xl font-bold">Hur påverkar RUT priset?</h2><p className="iboren-text-muted-dark mt-3 leading-8">Prisindikatorn visar både totalpris och uppskattat kundpris efter RUT där det är relevant.</p></div>
          <div className="iboren-card-glass iboren-card-glass-hover rounded-[2rem] p-6"><h2 className="iboren-gold-accent display text-3xl font-bold">Viktigt</h2><p className="iboren-text-muted-dark mt-3 leading-8">RUT beror på kundens villkor och tjänstens typ. Slutligt pris bekräftas innan uppdraget startar.</p></div>
          <div className="iboren-card-glass rounded-[2rem] p-6 text-porcelain">
            <h2 className="display text-3xl font-bold">Jämför priser före och efter RUT</h2>
            <ul className="iboren-gold-accent mt-4 space-y-3 leading-7 underline underline-offset-4">
              <li><Link href="/hemstadning-sodertalje#hemstadning-price-examples">Hemstädning i Södertälje för 65 m²</Link></li>
              <li><Link href="/fonsterputs-sodertalje#fonsterputs-prisexempel">Fönsterputs i Södertälje för 8 eller 20 fönster</Link></li>
              <li><Link href="/flyttstadning-stockholm#move-out-price-examples">Flyttstädning i Stockholm för 35, 65 eller 95 m²</Link></li>
            </ul>
            <Link href="/priser#pris-kalkylator" className="btn-primary mt-6">Beräkna mitt pris</Link>
          </div>
        </section>
      </article>
    </main>
  );
}
