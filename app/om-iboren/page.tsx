import { publicPageMetadata } from "../lib/siteMetadata";
import type { Metadata } from "next";
import Link from "next/link";
import WebsiteServiceLink from "../components/WebsiteServiceLink";
import { ArrowRight, CheckCircle2, Mail, MapPin, ShieldCheck } from "lucide-react";

export const metadata: Metadata = publicPageMetadata("/om-oss", {
  title: "Om Iboren – Städning och webbutveckling",
  description: "Iboren erbjuder städtjänster i Södertälje och Stockholm samt utveckling av webbplatser för privatpersoner och företag.",
  keywords: ["Iboren", "om Iboren", "städfirma Södertälje", "städfirma Stockholm", "hemstädning Södertälje", "flyttstädning Stockholm"],
});

const points = [
  "Lokal städning för hem och företag i Södertälje och Stockholm",
  "Tydlig kommunikation från första förfrågan till utfört uppdrag",
  "Prisbild, omfattning och önskat datum gås igenom innan uppdrag bekräftas",
  "RUT-avdrag hanteras tydligt för privatpersoner där det är aktuellt"
];

const schema = {
  "@context": "https://schema.org",
  "@type": "AboutPage",
  "@id": "https://iboren.se/om-oss#about",
  url: "https://iboren.se/om-oss",
  name: "Om Iboren",
  description: "Iboren erbjuder städning och utveckling av webbplatser för privatpersoner och företag.",
  mainEntity: { "@id": "https://iboren.se/#organization" }
};

export default function OmIborenPage() {
  return (
    <main className="iboren-page-dark min-h-screen">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, "\u003c") }} />
      <section className="relative py-20 md:py-28">
        <div className="luxe-container relative grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,.9fr)] lg:items-center">
          <div>
            <Link href="/" className="service-back-link iboren-gold-accent inline-flex min-h-11 items-center text-sm font-bold">← Tillbaka</Link>
            <p className="iboren-gold-accent text-xs font-bold uppercase tracking-[.12em]">Städning och webbutveckling</p>
            <h1 className="display mt-4">Om Iboren</h1>
            <p className="iboren-text-muted-dark mt-4 max-w-2xl text-lg leading-7 md:text-xl md:leading-8">Iboren erbjuder städtjänster i Södertälje och Stockholm samt utveckling av webbplatser för privatpersoner och företag. Vi går igenom behov, omfattning, tid och pris innan ett uppdrag bekräftas.</p>
            <p className="iboren-text-muted-dark mt-4 max-w-2xl leading-7">För städning samlar vi rätt information från början: tjänst, adress, storlek, datum, kontaktuppgifter och särskilda önskemål. Det gör det enklare att ge rätt återkoppling och bekräfta uppdraget på ett tryggt sätt.</p>
            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              <Link href="/#booking" className="btn-primary">Starta förfrågan <ArrowRight size={18} /></Link>
              <Link href="/stadning-sodertalje" className="btn-secondary">Städning i Södertälje</Link>
            </div>
          </div>
          <aside className="service-panel iboren-card-glass p-5 sm:p-8">
            <div className="iboren-gold-accent mb-6 grid h-16 w-16 place-items-center rounded-full border border-gold/30 bg-gold/10"><ShieldCheck size={30} /></div>
            <h2 className="display">Tryggare städning från första kontakt.</h2>
            <div className="mt-7 grid gap-4">
              {points.map((item) => <p key={item} className="iboren-text-muted-dark flex gap-3"><CheckCircle2 className="mt-1 h-5 w-5 shrink-0 iboren-gold-accent" /> {item}</p>)}
            </div>
          </aside>
        </div>
      </section>

      <section className="luxe-container pb-16"><WebsiteServiceLink /></section>

      <section className="iboren-section-dark py-16">
        <div className="luxe-container grid gap-5 md:grid-cols-3">
          <Info icon={<MapPin />} title="Lokalt fokus" text="Iboren arbetar med städning i Södertälje och Stockholm och bygger innehåll och serviceflöde runt lokala kundbehov." />
          <Info icon={<ShieldCheck />} title="Tydlig bekräftelse" text="En förfrågan är inte automatiskt bekräftad. Tid, omfattning, prisbild och villkor gås igenom innan uppdraget startar." />
          <Info icon={<Mail />} title="Enkel kontakt" text="Kunder får bekräftelse via e-post och kan kontakta Iboren direkt via hej@iboren.se." />
        </div>
      </section>

      <section className="py-16">
        <div className="iboren-card-glass luxe-container max-w-4xl p-5 sm:p-8">
          <p className="text-xs font-black uppercase tracking-[.28em] text-gold">Iboren</p>
          <h2 className="display mt-3 text-4xl font-bold md:text-6xl">Städning med tydlighet och ansvar.</h2>
          <p className="mt-5 max-w-2xl leading-8 text-porcelain/72">Målet är att göra det enkelt att beskriva vad som ska städas, få rätt återkoppling och känna sig trygg innan uppdraget bekräftas.</p>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <Link href="/#booking" className="btn-primary">Skicka förfrågan</Link>
            <a href="mailto:hej@iboren.se" className="btn-secondary">hej@iboren.se</a>
            <a href="tel:+46760354141" className="btn-secondary">076 035 41 41</a>
          </div>
        </div>
      </section>
    </main>
  );
}

function Info({ icon, title, text }: { icon: React.ReactNode; title: string; text: string }) {
  return <article className="iboren-card-glass p-6"><div className="iboren-gold-accent mb-6 grid h-12 w-12 place-items-center rounded-full border border-gold/30 bg-gold/10">{icon}</div><h3 className="display text-3xl font-bold">{title}</h3><p className="iboren-text-muted-dark mt-3 leading-7">{text}</p></article>;
}
