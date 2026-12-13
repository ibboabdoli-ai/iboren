import Link from "next/link";
import { ArrowRight, BadgePercent, CheckCircle2, ShieldCheck } from "lucide-react";
import { quotePriceHref, quoteRequestHref } from "../lib/quoteRequest";
import { businessPhone } from "../lib/businessContact";

const localServices: Record<string, { slug: string; label: string }> = {
  Hemstädning: { slug: "hemstadning", label: "Se prisexempel för ditt hem" },
  Flyttstädning: { slug: "flyttstadning", label: "Se prisexempel inför flytten" },
  Kontorsstädning: { slug: "kontorsstadning", label: "Planera städningen på ert kontor" },
  Fönsterputs: { slug: "fonsterputs", label: "Se prisexempel för fönsterputs" }
};

export type ServicePageData = {
  title: string;
  intro: string;
  priceText: string;
  included: string[];
  faq: Array<{ question: string; answer: string }>;
};

export default function ServicePage({ service, children }: { service: ServicePageData; children?: React.ReactNode }) {
  const isOfficeCleaning = service.title === "Kontorsstädning";
  const local = localServices[service.title];
  const requestHref = quoteRequestHref("sv", { service: service.title });
  const priceHref = quotePriceHref("sv", { service: service.title });
  const heroImages: Record<string, { src: string; alt: string }> = {
    Hemstädning: { src: "/service-heroes/home-cleaning.webp", alt: "Ljust och välstädat hem" },
    Flyttstädning: { src: "/service-heroes/move-out-cleaning.webp", alt: "Tom och välstädad bostad inför överlämning" },
    Kontorsstädning: { src: "/service-heroes/office-cleaning.webp", alt: "Rent och organiserat kontor" },
    Fönsterputs: { src: "/service-heroes/window-cleaning.webp", alt: "Klara fönster i ett ljust rum" }
  };
  const heroImage = heroImages[service.title];
  const trustItems = isOfficeCleaning
    ? [
        { title: "Tydlig offert", text: "Vi anpassar upplägg, tider och omfattning efter lokalen och återkommer med en tydlig offert." },
        { title: "Tider och tillträde", text: "Ange när ni vill ha städat och hur vi kommer in i lokalen." },
        { title: "Tydlig uppföljning", text: "Förfrågan samlar underlaget som behövs innan upplägg och pris bekräftas." },
      ]
    : [
        { title: "Tydlig prisbild", text: "Iboren gör första steget enkelt, tydligt och lätt att följa upp." },
        { title: "RUT-avdrag", text: "RUT gäller normalt för upp till 50% av godkänd arbetskostnad, om kunden uppfyller villkoren och har RUT kvar. Material, resor och andra kostnader ingår inte." },
        { title: "Snabb återkoppling", text: "Iboren gör första steget enkelt, tydligt och lätt att följa upp." },
      ];

  return (
    <main className="service-page-dark min-h-screen">
      <section className="service-hero relative isolate overflow-hidden py-20 md:py-28">
        {heroImage && <img src={heroImage.src} alt="" aria-hidden="true" className="absolute inset-0 h-full w-full object-cover" />}
        {heroImage && <div aria-hidden="true" className="absolute inset-0 bg-[linear-gradient(90deg,rgba(24,25,23,.78)_0%,rgba(24,25,23,.54)_46%,rgba(24,25,23,.18)_100%)]" />}
        <div className="luxe-container relative z-10 grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,.9fr)] lg:items-start">
          <div className="min-w-0">
            <Link href="/tjanster" className="service-back-link mb-10 inline-flex text-sm font-bold">← Alla tjänster</Link>
            <p className="service-eyebrow text-xs font-black uppercase tracking-[.32em]">Tjänst</p>
            <h1 className="service-title display mt-4 max-w-full text-[clamp(2.35rem,10vw,3.15rem)] font-bold leading-[.95] [overflow-wrap:anywhere] md:text-6xl lg:text-[clamp(3rem,5.5vw,4.5rem)]">{service.title}</h1>
            <p className="service-lead mt-7 max-w-2xl text-lg leading-8 md:text-xl">{service.intro}</p>
            <div className="mt-8 flex flex-col flex-wrap gap-3 sm:flex-row">
              <Link href={priceHref} className="btn-primary">Få pris direkt <ArrowRight size={18} /></Link>
              <Link href={requestHref} className="btn-secondary">Skicka förfrågan</Link>
            </div>
            {local && (
              <a href={businessPhone.href} className="mt-4 inline-flex min-h-11 items-center gap-2 font-bold text-porcelain underline underline-offset-4">
                Ring {businessPhone.label}
              </a>
            )}
          </div>

          <aside className="service-panel iboren-card-glass iboren-card-glass-hover rounded-[2.5rem] p-8 shadow-luxe backdrop-blur-xl">
            <div className="service-icon mb-10 grid h-16 w-16 place-items-center rounded-full"><BadgePercent size={30} /></div>
            <h2 className="display text-4xl font-bold">{isOfficeCleaning ? "Offert och upplägg" : "Pris och RUT"}</h2>
            <p className="mt-5 leading-8">{service.priceText}</p>
            {local && (
              <nav className="mt-5" aria-label={local.label}>
                <h3 className="font-bold">{local.label}</h3>
                {(["Södertälje", "Stockholm"] as const).map((city) => (
                  <Link key={city} href={`/${local.slug}-${city === "Stockholm" ? "stockholm" : "sodertalje"}`}
                    className="flex min-h-11 items-center justify-between gap-2 py-2 text-gold underline underline-offset-4">
                    {service.title} i {city}
                    <ArrowRight size={16} aria-hidden="true" className="shrink-0" />
                  </Link>
                ))}
              </nav>
            )}
            <p className="service-card mt-5 rounded-2xl p-4 text-sm leading-7">Priset är en uppskattning. Slutligt pris bekräftas efter bokningsförfrågan.</p>
          </aside>
        </div>
      </section>

      <section className="py-16">
        <div className="luxe-container grid gap-10 md:grid-cols-[.9fr_1.1fr] md:items-start">
          <div>
            <p className="service-eyebrow text-xs font-black uppercase tracking-[.32em]">Ingår</p>
            <h2 className="display mt-3 text-4xl font-bold md:text-6xl">Vad ingår?</h2>
            <p className="mt-5 leading-8">Omfattningen anpassas efter bostad, lokal, skick och önskemål. Här är vanliga delar i förfrågan.</p>
          </div>
          <div className="grid gap-4">
            {service.included.map((item) => <p key={item} className="service-card iboren-card-glass iboren-card-glass-hover flex gap-3 rounded-2xl p-5 shadow-sm"><CheckCircle2 className="iboren-gold-accent mt-1 h-5 w-5 shrink-0" /> {item}</p>)}
          </div>
        </div>
      </section>

      <section className="py-16">
        <div className="luxe-container grid gap-5 lg:grid-cols-3">
          {trustItems.map((item) => <article key={item.title} className="iboren-card-glass iboren-card-glass-hover rounded-[2rem] p-6 shadow-soft"><ShieldCheck className="iboren-gold-accent mb-5" /><h3 className="display text-3xl font-bold">{item.title}</h3><p className="iboren-text-muted-dark mt-3 leading-7">{item.text}</p></article>)}
        </div>
      </section>

      <section className="py-16">
        <div className="luxe-container max-w-4xl">
          <p className="service-eyebrow text-xs font-black uppercase tracking-[.32em]">FAQ</p>
          <h2 className="display mt-3 text-4xl font-bold md:text-6xl">Vanliga frågor</h2>
          <div className="mt-10 grid gap-4">
            {service.faq.map((item) => <article key={item.question} className="iboren-card-glass iboren-card-glass-hover rounded-[1.5rem] p-6 shadow-sm"><h3 className="font-bold">{item.question}</h3><p className="iboren-text-muted-dark mt-2 leading-7">{item.answer}</p></article>)}
          </div>
          <div className="service-cta-card iboren-card-glass iboren-card-glass-hover mt-10 rounded-[2rem] p-7"><h2 className="display text-4xl font-bold">Vill du gå vidare?</h2><p className="iboren-text-muted-dark mt-3">Beräkna ett uppskattat pris eller skicka en bokningsförfrågan.</p><div className="mt-6 flex flex-col gap-3 sm:flex-row"><Link href={priceHref} className="inline-flex rounded-full bg-gold px-5 py-3 text-sm font-black uppercase tracking-[.12em] text-ink">Få pris direkt</Link><Link href={requestHref} className="inline-flex rounded-full border border-gold/35 px-5 py-3 text-sm font-bold text-gold">Skicka förfrågan</Link></div></div>
        </div>
      </section>
      {children}
    </main>
  );
}
