import { publicPageMetadata } from "../lib/siteMetadata";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Home, MapPin, Truck, Building2, Sparkles, PanelsTopLeft, Phone } from "lucide-react";
import FaqStructuredData from "../FaqStructuredData";
import { businessPhone } from "../lib/businessContact";
import { quotePriceHref, quoteRequestHref } from "../lib/quoteRequest";

const area = "Södertälje";
const title = "Städfirma i Södertälje – Pris & städtjänster | Iboren";
const description = "Välj hemstädning, flyttstädning, fönsterputs, storstädning eller kontorsstädning i Södertälje. Beräkna pris och be om offert utan konto. Tid och slutpris bekräftas.";

export const metadata: Metadata = publicPageMetadata("/stadning-sodertalje", {
  title,
  description,
  keywords: ["städning Södertälje", "hemstädning Södertälje", "flyttstädning Södertälje", "städfirma Södertälje", "kontorsstädning Södertälje", "fönsterputs Södertälje"],
  openGraph: {
    title,
    description,
    url: "https://iboren.se/stadning-sodertalje",
  },
});

const services = [
  { icon: <Home />, service: "Hemstädning", href: "/hemstadning-sodertalje", text: "Börja med en betald engångsstädning. Om du vill fortsätta varannan vecka kommer vi överens om tid och pris per besök.", details: "Yta, antal rum och badrum samt önskemål om material." },
  { icon: <Truck />, service: "Flyttstädning", href: "/flyttstadning-sodertalje", text: "När bostaden ska lämnas över efter en flytt. Läs checklistan och se prisexempel med RUT.", details: "Yta, om bostaden är tömd och datum för besiktning eller nyckelöverlämning." },
  { icon: <PanelsTopLeft />, service: "Fönsterputs", href: "/fonsterputs-sodertalje", text: "För insida, utsida eller båda sidor av fönstren. Se prisexempel och ange vilka glasytor du behöver hjälp med.", details: "Antal fönster, vilka sidor, inglasad balkong och eventuell svår åtkomst." },
  { icon: <Sparkles />, service: "Storstädning", href: "/tjanster/storstadning", text: "När hemmet behöver en grundligare genomgång än vanlig hemstädning. Omfattningen stäms av före bokning.", details: "Bostadens storlek, skick och vilka rum eller moment som behöver extra tid." },
  { icon: <Building2 />, service: "Kontorsstädning", href: "/kontorsstadning-sodertalje", text: "För mindre kontor kan vi komma överens om en checklista för arbetsytor, toaletter och pentry. Be om ett månadspris utan RUT.", details: "Yta, antal besök i veckan, tider och tillträde." },
];

const faq = [
  { q: "Kan jag boka städning i Södertälje direkt online?", a: "Du kan skicka en bokningsförfrågan direkt via Iboren. Bokningen blir bekräftad först när tid, omfattning och villkor har stämts av." },
  { q: "Vilken städning ska jag välja?", a: "Välj hemstädning för löpande eller enstaka hjälp hemma, flyttstädning inför överlämning, fönsterputs för glasytorna och storstädning för en grundligare genomgång av hemmet. Kontorsstädning gäller företag och lokaler. Beskriv gärna behovet om du är osäker, så stämmer vi av omfattningen." },
  { q: "Behöver jag logga in?", a: "Nej, du kan skicka en förfrågan utan konto. Om du loggar in kan du spara och följa dina förfrågningar på din profil." },
  { q: "Vilka uppgifter behövs för en offert?", a: "Ange tjänst, adress i Södertälje, önskat datum och kontaktuppgifter. För hemstädning, flyttstädning och storstädning behövs uppgifter om bostadens storlek och skick. För fönsterputs anger du antal fönster, sidor och åtkomst i stället för bostadens yta. För kontor beskriver du lokalen och önskad frekvens. Du kan skriva adressen manuellt." },
  { q: "Är prisberäkningen ett fast pris?", a: "Nej, den är en uppskattning utifrån de uppgifter du anger. Omfattning, tillgänglig tid och slutpris bekräftas innan bokningen blir bindande. Du kan läsa prisexempel på tjänstesidorna eller beräkna ett förslag för ditt uppdrag." }
];

export default function StadningSodertaljePage() {
  return (
    <main className="iboren-page-dark min-h-screen overflow-x-hidden">
      <FaqStructuredData items={faq} />
      <section className="relative overflow-hidden py-20 md:py-28">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_70%_20%,rgba(212,165,116,.35),transparent_32%),radial-gradient(circle_at_18%_75%,rgba(107,39,55,.14),transparent_34%)]" />
        <div className="luxe-container relative grid gap-10 lg:grid-cols-[1fr_.9fr] lg:items-center">
          <div>
            <Link href="/" className="iboren-gold-accent mb-4 inline-flex text-sm font-bold">← Tillbaka</Link>
            <p className="iboren-gold-accent text-[11px] font-bold uppercase tracking-[.38em]">Lokal städservice</p>
            <h1 className="display mt-4 max-w-full break-words text-[clamp(2.4rem,8vw,4.5rem)] font-bold leading-[.95] text-porcelain">Städning i Södertälje</h1>
            <p className="iboren-text-muted-dark mt-5 max-w-2xl text-lg leading-7">Behöver du städhjälp en gång eller regelbundet? Be om offert utan konto. Vi stämmer av tid, omfattning och pris före bokning.</p>
            <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1">
              <a href={businessPhone.href} className="iboren-gold-accent inline-flex min-h-11 items-center gap-2 font-bold underline underline-offset-4"><Phone size={17} aria-hidden="true" /> Ring {businessPhone.label}</a>
              <Link href="/hemstadning-sodertalje" className="inline-flex min-h-11 items-center font-bold text-porcelain underline underline-offset-4">Hemstädning varannan vecka</Link>
            </div>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              <Link href="#tjanster" className="btn-primary">Välj städtjänst <ArrowRight size={18} aria-hidden="true" /></Link>
              <Link href={quotePriceHref("sv", { area })} data-site-analytics-event="quote_cta_click" className="btn-secondary">Beräkna pris</Link>
            </div>
          </div>
          <aside className="iboren-card-glass iboren-card-glass-hover rounded-[2.5rem] p-8">
            <div className="iboren-gold-accent mb-12 grid h-16 w-16 place-items-center rounded-full border border-gold/30 bg-gold/10"><MapPin size={30} /></div>
            <h2 className="display break-words text-3xl font-bold text-porcelain sm:text-4xl">En förfrågan som passar ditt uppdrag.</h2>
            <div className="mt-7 grid gap-4">
              {["Välj den tjänst du behöver", "Lämna uppgifter som passar tjänsten", "Ange önskat datum och hur vi når dig", "Få omfattning och slutpris bekräftade"].map((item) => <p key={item} className="iboren-text-muted-dark flex gap-3"><CheckCircle2 aria-hidden="true" className="iboren-gold-accent mt-1 h-5 w-5 shrink-0" /> {item}</p>)}
            </div>
          </aside>
        </div>
      </section>

      <section id="tjanster" className="iboren-section-dark scroll-mt-24 py-16">
        <div className="luxe-container">
          <p className="iboren-gold-accent text-[11px] font-bold uppercase tracking-[.38em]">Tjänster i Södertälje</p>
          <h2 className="display mt-3 text-4xl font-bold text-porcelain md:text-6xl">Välj rätt städning för behovet.</h2>
          <div className="mt-10 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {services.map((service) => (
              <article key={service.service} className="iboren-card-glass iboren-card-glass-hover flex min-w-0 flex-col rounded-[2rem] p-6">
                <div className="iboren-gold-accent mb-6 grid h-12 w-12 place-items-center rounded-full border border-gold/30 bg-gold/10">{service.icon}</div>
                <h3 className="display break-words text-2xl font-bold text-porcelain">
                  <Link href={service.href} className="underline decoration-gold/50 underline-offset-4 hover:text-gold">{service.service} i Södertälje</Link>
                </h3>
                <p className="iboren-text-muted-dark mt-3 leading-7">{service.text}</p>
                <p className="iboren-text-muted-dark mt-4 text-sm leading-6"><span className="font-bold text-porcelain">Bra att ange:</span> {service.details}</p>
                <div className="mt-auto flex flex-wrap items-center gap-3 pt-6">
                  <Link href={quoteRequestHref("sv", { service: service.service, area })} aria-label={`Be om offert för ${service.service.toLowerCase()} i Södertälje`} data-site-analytics-event="booking_cta_click" className="btn-primary">Be om offert <ArrowRight size={16} aria-hidden="true" /></Link>
                  <Link href={quotePriceHref("sv", { service: service.service, area })} aria-label={`Beräkna pris för ${service.service.toLowerCase()} i Södertälje`} className="iboren-gold-accent inline-flex min-h-11 items-center font-bold underline underline-offset-4">Beräkna pris</Link>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="iboren-page-dark py-16">
        <div className="luxe-container max-w-4xl">
          <div className="iboren-card-glass mb-12 rounded-[2rem] p-7">
            <p className="iboren-gold-accent text-[11px] font-bold uppercase tracking-[.38em]">Pris och RUT i Södertälje</p>
            <h2 className="display mt-3 break-words text-3xl font-bold text-porcelain sm:text-4xl">Se ett prisförslag innan du skickar.</h2>
            <p className="iboren-text-muted-dark mt-4 leading-8">För privat städning visas pris före och efter RUT samt uppskattad tid. Alla privatpriser visas inklusive moms. Iboren bekräftar omfattning, tid och slutpris innan förfrågan blir bindande.</p>
          </div>
          <section aria-labelledby="stadomraden" className="iboren-card-glass mb-12 rounded-[2rem] p-7">
            <h2 id="stadomraden" className="display break-words text-3xl font-bold text-porcelain sm:text-4xl">Områden vi städar i</h2>
            <p className="iboren-text-muted-dark mt-4 leading-8">Du kan be om offert för städning i Södertälje, till exempel i Blombacka, Pershagen, Ronna, Saltskog och Västergård. Ange adress och önskat datum så ser vi vilka tider som finns innan du bokar.</p>
          </section>
          <p className="iboren-gold-accent text-[11px] font-bold uppercase tracking-[.38em]">FAQ</p>
          <h2 className="display mt-3 text-4xl font-bold text-porcelain md:text-6xl">Vanliga frågor om städning i Södertälje.</h2>
          <div className="mt-10 grid gap-4">
            {faq.map((item) => <article key={item.q} className="iboren-card-glass iboren-card-glass-hover rounded-[1.5rem] p-6"><h3 className="iboren-gold-accent font-bold">{item.q}</h3><p className="iboren-text-muted-dark mt-2 leading-7">{item.a}</p></article>)}
          </div>
          <div className="iboren-card-glass iboren-card-glass-hover mt-10 rounded-[2rem] p-7"><h2 className="display break-words text-3xl font-bold text-porcelain sm:text-4xl">Redo att skicka förfrågan?</h2><p className="iboren-text-muted-dark mt-3">Fyll i tjänst, adress, datum och kontaktuppgifter så återkommer Iboren.</p><Link href={quoteRequestHref("sv", { area })} data-site-analytics-event="booking_cta_click" className="btn-primary mt-6">Skicka förfrågan utan konto</Link></div>
        </div>
      </section>
    </main>
  );
}
