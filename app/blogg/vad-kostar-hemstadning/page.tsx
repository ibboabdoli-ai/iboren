import { publicPageMetadata } from "../../lib/siteMetadata";
import type { Metadata } from "next";
import Link from "next/link";
import { estimatePrice, formatSek } from "../../lib/pricingCalculator";
import { quotePriceHref, quoteRequestHref } from "../../lib/quoteRequest";

const context = { service: "Hemstädning" };

export const metadata: Metadata = publicPageMetadata("/blogg/vad-kostar-hemstadning", {
  title: "Vad kostar hemstädning? Pris för 54 och 65 m² | Iboren",
  description: "Se priset för ett enstaka besök i en bostad på 54 m² före och efter RUT. Jämför med 65 m² i Södertälje och beräkna priset för ditt hem.",
});

export default function Page() {
  const example = estimatePrice({
    service: "Hemstädning", sqm: 54, frequency: "Engång", bathrooms: 1, rooms: 2,
    windows: 0, officeVisits: 0, officeToilets: 0, condition: "Normal",
    furnished: "Möblerad", pets: "Nej", floor: 0, elevator: "Nej",
    parking: "Ja", access: "Normal", shortNotice: "Nej", weekend: "Nej",
    windowSide: "Båda sidor", balconyGlass: "Nej", kitchen: "Nej",
    selectedAddOns: [], useRut: true, supplies: "customer"
  });
  return (
    <main className="iboren-page-dark min-h-screen">
      <article className="luxe-container max-w-4xl py-24">
        <Link href="/blogg" className="iboren-gold-accent mb-10 inline-flex text-sm font-bold">← Städguide</Link>
        <p className="eyebrow">Prisguide</p>
        <h1 className="display mt-4 text-4xl font-bold leading-tight text-porcelain sm:text-6xl">Vad kostar hemstädning?</h1>
        <p className="iboren-text-muted-dark mt-6 text-lg leading-8">
          För ett enstaka besök i en lägenhet på 54 m² visar vår prisberäknare{" "}
          <strong className="text-porcelain">{formatSek(example.afterRut)} efter möjligt RUT-avdrag</strong>{" "}
          och {formatSek(example.beforeRut)} före avdrag, inklusive moms.
        </p>
        <p className="iboren-text-muted-dark mt-3 leading-7">
          Exemplet gäller två rum och ett badrum i normalt skick, med eget städmaterial och utan tillval.
          Vi bekräftar slutpriset med dig före bokning.
        </p>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
          <Link href={quotePriceHref("sv", context)} className="btn-primary">Beräkna mitt pris</Link>
          <Link href={quoteRequestHref("sv", context)} className="btn-secondary">Be om offert utan konto</Link>
        </div>
        <section className="mt-12">
          <h2 className="display text-3xl font-bold text-porcelain">En gång eller varannan vecka?</h2>
          <p className="iboren-text-muted-dark mt-4 leading-8">
            Jämför priset per besök för samma bostad på 65 m² med tre rum och ett badrum.
            Se våra exempel för{" "}
            <Link href="/hemstadning-sodertalje#hemstadning-price-examples" className="iboren-gold-accent underline underline-offset-4">hemstädning i Södertälje</Link>{" "}
            eller läs om <Link href="/hemstadning-stockholm" className="iboren-gold-accent underline underline-offset-4">hemstädning i Stockholm</Link>.
          </p>
        </section>
        <section className="mt-10">
          <h2 className="display text-3xl font-bold text-porcelain">Vad påverkar priset?</h2>
          <p className="iboren-text-muted-dark mt-4 leading-8">
            Antal rum och badrum, husdjur och hur ofta vi kommer påverkar tidsåtgången.
            Om du vill ha fönstren putsade vid samma besök kan du välja det som tillval.
            För enbart fönsterputs kan du jämföra{" "}
            <Link href="/fonsterputs-sodertalje#fonsterputs-prisexempel" className="iboren-gold-accent underline underline-offset-4">priser för 8 och 20 fönster i Södertälje</Link>.
          </p>
        </section>
      </article>
    </main>
  );
}
