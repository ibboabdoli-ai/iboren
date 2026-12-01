import { publicPageMetadata } from "../../lib/siteMetadata";
import type { Metadata } from "next";
import Link from "next/link";
import { estimatePrice, formatSek } from "../../lib/pricingCalculator";

export const metadata: Metadata = publicPageMetadata("/blogg/vad-kostar-hemstadning", {
  title: "Vad kostar hemstädning? – Iboren",
  description: "Guide om vad som påverkar priset för hemstädning och hur RUT-avdrag påverkar kundpriset.",
});

export default function Page() {
  const example = estimatePrice({
    service: "Hemstädning", sqm: 54, frequency: "Engång", bathrooms: 1, rooms: 2,
    windows: 0, officeVisits: 0, officeToilets: 0, condition: "Normal",
    furnished: "Möblerad", pets: "Nej", floor: 0, elevator: "Nej",
    parking: "Ja", access: "Normal", shortNotice: "Nej", weekend: "Nej",
    windowSide: "Båda sidor", balconyGlass: "Nej", kitchen: "Nej",
    selectedAddOns: [], useRut: true
  });
  return (
    <main className="iboren-page-dark min-h-screen">
      <article className="luxe-container max-w-4xl py-24">
        <Link href="/blogg" className="iboren-gold-accent mb-10 inline-flex text-sm font-bold">← Städguide</Link>
        <p className="eyebrow">Prisguide</p>
        <h1 className="display mt-4 text-5xl font-bold leading-[.9] text-porcelain md:text-7xl">Vad kostar hemstädning?</h1>
        <p className="iboren-text-muted-dark mt-7 text-lg leading-8">Priset för hemstädning påverkas främst av bostadens storlek, antal badrum, frekvens och vilka tillval som behövs.</p>
        <section className="mt-10 grid gap-5">
          <div className="iboren-card-glass rounded-[2rem] p-6"><h2 className="iboren-gold-accent display text-3xl font-bold">Ett konkret räkneexempel</h2><p className="iboren-text-muted-dark mt-3 leading-8">För en engångsstädning av 54 kvm, med ett badrum, två rum, normalt skick och inga tillval, visar vår prisberäknare {formatSek(example.beforeRut)} före RUT och {formatSek(example.afterRut)} efter möjligt RUT-avdrag. Det är en prisindikation; uppgifterna och slutpriset bekräftas innan uppdraget startar.</p></div>
          <div className="iboren-card-glass iboren-card-glass-hover rounded-[2rem] p-6"><h2 className="iboren-gold-accent display text-3xl font-bold">Vanliga prisfaktorer</h2><p className="iboren-text-muted-dark mt-3 leading-8">Yta, antal rum, antal badrum, husdjur, tillval och om städningen är återkommande påverkar tiden och priset.</p></div>
          <div className="iboren-card-glass iboren-card-glass-hover rounded-[2rem] p-6"><h2 className="iboren-gold-accent display text-3xl font-bold">RUT-avdrag</h2><p className="iboren-text-muted-dark mt-3 leading-8">För hemstädning kan RUT-avdrag normalt minska kundens kostnad om villkoren är uppfyllda.</p></div>
          <div className="iboren-card-glass iboren-card-glass-hover rounded-[2rem] p-6 text-porcelain"><h2 className="display text-3xl font-bold">Vill du räkna själv?</h2><p className="iboren-text-muted-dark mt-3 leading-8">Använd Iborens prisindikator för att få en uppskattning innan du skickar en förfrågan.</p><Link href="/priser" className="mt-6 inline-flex rounded-full bg-gold px-5 py-3 text-sm font-black uppercase tracking-[.12em] text-ink">Beräkna pris</Link></div>
        </section>
      </article>
    </main>
  );
}
