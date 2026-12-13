import { publicPageMetadata } from "../lib/siteMetadata";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Building2, Home, PanelsTopLeft, Phone, Sparkles, Truck } from "lucide-react";
import FaqStructuredData from "../FaqStructuredData";
import { businessPhone } from "../lib/businessContact";
import { quotePriceHref, quoteRequestHref } from "../lib/quoteRequest";

const area = "Stockholm";
export const metadata: Metadata = publicPageMetadata("/stadning-stockholm", {
  title: "Städfirma i Stockholm – Beräkna pris och be om offert | Iboren",
  description: "Jämför hemstädning, flyttstädning, storstädning, fönsterputs och kontorsstädning i Stockholm. Beräkna pris och be om en offert utan konto.",
});

const services = [
  { icon: <Home />, name: "Hemstädning", href: "/hemstadning-stockholm", text: "Börja med en betald engångsstädning. Om du vill fortsätta varannan vecka kommer vi överens om tid och pris per besök." },
  { icon: <Truck />, name: "Flyttstädning", href: "/flyttstadning-stockholm", text: "Jämför pris för 35, 65 och 95 m². Ange när bostaden blir tom och när du behöver lämna nycklarna." },
  { icon: <PanelsTopLeft />, name: "Fönsterputs", href: "/fonsterputs-stockholm", text: "Räkna fönstren och välj insida, utsida eller båda sidor. Ange om du även vill ha hjälp med en inglasad balkong." },
  { icon: <Sparkles />, name: "Storstädning", href: "/tjanster/storstadning", text: "För en grundligare genomgång när du bor kvar. Ange vilka rum och ytor som behöver extra tid." },
  { icon: <Building2 />, name: "Kontorsstädning", href: "/kontorsstadning-stockholm", text: "För mindre kontor kan vi komma överens om en checklista för arbetsytor, toaletter och pentry. Be om ett månadspris utan RUT." },
];

const faq = [
  { q: "Kan jag skicka en städförfrågan i Stockholm online?", a: "Ja. Välj tjänst på sidan så är Stockholm och tjänsten redan valda i formuläret. Du kan be om offert utan konto." },
  { q: "Är bokningen bindande direkt?", a: "Nej. En inskickad förfrågan blir bekräftad först när tid, omfattning och villkor har stämts av." },
  { q: "Vilka tjänster går att välja?", a: "Du kan välja hemstädning, flyttstädning, storstädning, kontorsstädning eller fönsterputs. Tillvalen beror på vilken tjänst du väljer." },
  { q: "Får jag bekräftelse via e-post?", a: "Ja. När förfrågan skickas får du en bekräftelse via e-post, och statusuppdateringar kan skickas när bokningen hanteras." }
];

export default function StadningStockholmPage() {
  return (
    <main className="iboren-page-dark min-h-screen overflow-x-hidden">
      <FaqStructuredData items={faq} />
      <section className="relative overflow-hidden pt-8 pb-12 md:py-20">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_70%_20%,rgba(212,165,116,.35),transparent_32%),radial-gradient(circle_at_18%_75%,rgba(107,39,55,.14),transparent_34%)]" />
        <div className="luxe-container relative grid gap-10 lg:grid-cols-[1fr_.9fr] lg:items-center">
          <div>
            <p className="iboren-gold-accent text-xs font-bold uppercase tracking-[.25em]">Iboren för hem och företag</p>
            <h1 className="display mt-4 break-words text-[clamp(2.4rem,8vw,4.5rem)] font-bold leading-[.98] text-porcelain">Städfirma i Stockholm</h1>
            <p className="iboren-text-muted-dark mt-5 max-w-xl text-lg leading-7">Välj tjänst för att be om offert utan konto. Vill du räkna först? Se pris före och efter RUT för hemmet eller ett månadspris för kontoret.</p>
            <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1">
              <a href={businessPhone.href} className="iboren-gold-accent inline-flex min-h-11 items-center gap-2 font-bold underline underline-offset-4"><Phone size={17} aria-hidden="true" /> Ring {businessPhone.label}</a>
              <Link href="/hemstadning-stockholm" className="inline-flex min-h-11 items-center font-bold text-porcelain underline underline-offset-4">Hemstädning varannan vecka</Link>
            </div>
            <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
              <Link href={quotePriceHref("sv", { area })} className="btn-primary">Beräkna pris <ArrowRight size={18} aria-hidden="true" /></Link>
            </div>
          </div>
          <aside className="iboren-card-glass min-w-0 rounded-[2rem] p-5 sm:p-8" aria-labelledby="stockholm-offert">
            <h2 id="stockholm-offert" className="display text-3xl font-bold text-porcelain">Vad vill du ha offert på?</h2>
            <ul className="mt-4 divide-y divide-gold/20">
              {services.map(({ name, icon }) => (
                <li key={name}>
                  <Link href={quoteRequestHref("sv", { service: name, area })} aria-label={`Be om offert för ${name.toLowerCase()} i Stockholm`} className="flex min-h-14 items-center gap-3 py-3 font-bold text-porcelain hover:text-gold">
                    <span aria-hidden="true" className="iboren-gold-accent">{icon}</span>
                    {name}
                    <ArrowRight className="ml-auto shrink-0" size={18} aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
            <p className="iboren-text-muted-dark mt-3 text-sm">Vi bekräftar tid, omfattning och slutpris med dig innan du bokar.</p>
          </aside>
        </div>
      </section>

      <section className="iboren-section-dark py-16">
        <div className="luxe-container">
          <p className="iboren-gold-accent text-[11px] font-bold uppercase tracking-[.38em]">Tjänster i Stockholm</p>
          <h2 className="display mt-3 text-4xl font-bold text-porcelain md:text-6xl">Städning för hem, flytt och arbetsplats.</h2>
          <div className="mt-10 grid gap-5 md:grid-cols-2">
            {services.map(({ name, href, text }) => (
              <article key={name} className="iboren-card-glass flex min-w-0 flex-col rounded-[2rem] p-6">
                <h3 className="display break-words text-3xl font-bold text-porcelain">
                  <Link href={href} className="underline decoration-gold/40 underline-offset-4">{name}</Link>
                </h3>
                <p className="iboren-text-muted-dark mt-3 leading-7">{text}</p>
                <div className="mt-auto flex flex-wrap items-center gap-3 pt-5">
                  <Link href={quoteRequestHref("sv", { service: name, area })} aria-label={`Be om offert för ${name.toLowerCase()} i Stockholm`} className="btn-primary">Be om offert</Link>
                  <Link href={quotePriceHref("sv", { service: name, area })} aria-label={`Beräkna pris för ${name.toLowerCase()} i Stockholm`} className="iboren-gold-accent inline-flex min-h-11 items-center font-bold underline underline-offset-4">Beräkna pris</Link>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="iboren-page-dark py-16">
        <div className="luxe-container max-w-4xl">
          <div className="iboren-card-glass mb-12 rounded-[2rem] p-7">
            <p className="iboren-gold-accent text-[11px] font-bold uppercase tracking-[.38em]">Pris och RUT i Stockholm</p>
            <h2 className="display mt-3 text-4xl font-bold text-porcelain">Vad påverkar priset?</h2>
            <p className="iboren-text-muted-dark mt-4 leading-8">Ange våningsplan, hiss och parkeringsmöjligheter vid adressen. Svår åtkomst och tillval kan påverka priset. Privatpriser visas inklusive moms. RUT kan gälla för godkänd arbetskostnad om du uppfyller villkoren och har avdrag kvar. Företagsstädning beräknas utan RUT.</p>
          </div>
          <p className="iboren-gold-accent text-[11px] font-bold uppercase tracking-[.38em]">FAQ</p>
          <h2 className="display mt-3 text-4xl font-bold text-porcelain md:text-6xl">Vanliga frågor om städning i Stockholm.</h2>
          <div className="mt-10 grid gap-4">
            {faq.map((item) => <article key={item.q} className="iboren-card-glass iboren-card-glass-hover rounded-[1.5rem] p-6"><h3 className="iboren-gold-accent font-bold">{item.q}</h3><p className="iboren-text-muted-dark mt-2 leading-7">{item.a}</p></article>)}
          </div>
          <Link href={quoteRequestHref("sv", { area })} className="btn-primary mt-8">Be om offert utan konto</Link>
        </div>
      </section>
    </main>
  );
}
