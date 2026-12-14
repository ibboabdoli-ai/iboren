import { publicPageMetadata } from "../../lib/siteMetadata";
import type { Metadata } from "next";
import Link from "next/link";
import WebsiteServiceLink from "../../components/WebsiteServiceLink";
import { ArrowRight, CheckCircle2, Mail, MapPin, ShieldCheck } from "lucide-react";

export const metadata: Metadata = publicPageMetadata("/en/about", {
  title: "About Iboren – Cleaning and website development",
  description: "Iboren offers cleaning in Södertälje and Stockholm and website development for individuals and businesses.",
});

const points = [
  "Local cleaning for homes and businesses in Södertälje and Stockholm",
  "Clear communication from the first request to the completed job",
  "Scope, price indication and preferred date are reviewed before confirmation",
  "RUT deduction is handled clearly for private customers when applicable"
];

export default function EnglishAboutPage() {
  return (
    <main className="iboren-page-dark min-h-screen">
      <section className="relative py-20 md:py-28">
        <div className="luxe-container relative grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,.9fr)] lg:items-center">
          <div>
            <Link href="/en" className="service-back-link iboren-gold-accent inline-flex min-h-11 items-center text-sm font-bold">← Back</Link>
            <p className="iboren-gold-accent text-xs font-bold uppercase tracking-[.12em]">Cleaning and website development</p>
            <h1 className="display mt-4">About Iboren</h1>
            <p className="iboren-text-muted-dark mt-4 max-w-2xl text-lg leading-7 md:text-xl md:leading-8">Iboren offers cleaning in Södertälje and Stockholm and website development for individuals and businesses. We review your needs, scope, timeline and price before confirming a project.</p>
            <p className="iboren-text-muted-dark mt-4 max-w-2xl leading-7">For cleaning, we collect the right details from the start: service, address, size, date, contact details and special requests. This makes it easier to give the right response and confirm the job safely.</p>
            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              <Link href="/en#booking" className="btn-primary">Send request <ArrowRight size={18} /></Link>
              <Link href="/en/prices" className="btn-secondary">Calculate price</Link>
            </div>
          </div>
          <aside className="service-panel iboren-card-glass p-5 sm:p-8">
            <div className="iboren-gold-accent mb-6 grid h-16 w-16 place-items-center rounded-full border border-gold/30 bg-gold/10"><ShieldCheck size={30} /></div>
            <h2 className="display">Safer cleaning from first contact.</h2>
            <div className="mt-7 grid gap-4">
              {points.map((item) => <p key={item} className="iboren-text-muted-dark flex gap-3"><CheckCircle2 className="mt-1 h-5 w-5 shrink-0 iboren-gold-accent" /> {item}</p>)}
            </div>
          </aside>
        </div>
      </section>

      <section className="luxe-container pb-16"><WebsiteServiceLink language="en" /></section>

      <section className="iboren-section-dark py-16">
        <div className="luxe-container grid gap-5 md:grid-cols-3">
          <Info icon={<MapPin />} title="Local focus" text="Iboren works with cleaning in Södertälje and Stockholm and builds the service flow around local customer needs." />
          <Info icon={<ShieldCheck />} title="Clear confirmation" text="A request is not automatically confirmed. Time, scope, price indication and terms are reviewed before the job starts." />
          <Info icon={<Mail />} title="Simple contact" text="Customers receive confirmation by email and can contact Iboren directly at hej@iboren.se." />
        </div>
      </section>

      <section className="py-16">
        <div className="iboren-card-glass luxe-container max-w-4xl p-5 sm:p-8">
          <p className="text-xs font-black uppercase tracking-[.28em] text-gold">Iboren</p>
          <h2 className="display mt-3 text-4xl font-bold md:text-6xl">Cleaning with clarity and responsibility.</h2>
          <p className="mt-5 max-w-2xl leading-8 text-porcelain/72">The goal is to make it easy to describe what needs to be cleaned, receive the right response and feel secure before the job is confirmed.</p>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <Link href="/en#booking" className="btn-primary">Send request</Link>
            <a href="mailto:hej@iboren.se" className="btn-secondary">hej@iboren.se</a>
            <a href="tel:+46760354141" className="btn-secondary">+46 76 035 41 41</a>
          </div>
        </div>
      </section>
    </main>
  );
}

function Info({ icon, title, text }: { icon: React.ReactNode; title: string; text: string }) {
  return <article className="iboren-card-glass p-6"><div className="iboren-gold-accent mb-6 grid h-12 w-12 place-items-center rounded-full border border-gold/30 bg-gold/10">{icon}</div><h3 className="display text-3xl font-bold">{title}</h3><p className="iboren-text-muted-dark mt-3 leading-7">{text}</p></article>;
}
