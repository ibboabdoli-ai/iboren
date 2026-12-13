import Link from "next/link";
import { ArrowRight, CheckCircle2, Mail, Monitor, Phone } from "lucide-react";
import { businessPhone } from "./lib/businessContact";

const copy = {
  sv: {
    path: "/webbutveckling", home: "/", services: "/tjanster", back: "Alla tjänster",
    alternate: "/en/website-development", alternateLabel: "English",
    title: "Bygga hemsida med Iboren",
    eyebrow: "Webbutveckling · Södertälje",
    intro: "Iboren erbjuder utveckling av webbplatser för privatpersoner och företag. Berätta vad du vill att din hemsida ska göra, så går vi igenom innehåll, funktioner, omfattning, tid och pris tillsammans.",
    email: "Mejla om din webbplats", call: "Ring oss", subject: "Förfrågan om webbplats",
    body: "Hej Iboren!\n\nJag vill ha hjälp med en webbplats.\nSyfte och målgrupp: \nÖnskade sidor och funktioner: \nBefintlig webbplats (om det finns): \nÖnskad tidsplan: \nUngefärlig budget (valfritt): \n\nNamn och kontaktuppgifter: ",
    briefTitle: "Vad behöver din webbplats?",
    brief: ["Vad ska besökaren kunna göra?", "Vilka sidor och funktioner behöver du?", "Har du redan texter, bilder, domän eller en webbplats?", "När vill du komma igång?"],
    processTitle: "Från idé till överenskommet uppdrag",
    steps: [
      { title: "Beskriv ditt behov", text: "Skicka en kort beskrivning via e-post eller ring oss. Du behöver inte ha en färdig kravspecifikation." },
      { title: "Gå igenom omfattningen", text: "Vi stämmer av innehåll, funktioner och vad som behöver tas fram. Eventuella löpande kostnader och ansvar för drift gås igenom i offerten." },
      { title: "Bekräfta tid och pris", text: "Omfattning, tidsplan och pris behöver vara överenskomna innan arbetet börjar." }
    ],
    faqTitle: "Frågor om webbutveckling",
    faq: [
      { q: "Vad kostar det att bygga en hemsida?", a: "Priset beror på webbplatsens innehåll, antal sidor och funktioner. Beskriv ditt projekt så kan vi gå igenom underlaget för en offert." },
      { q: "Hur lång tid tar projektet?", a: "Tidsplanen beror på omfattningen och vilket material som finns färdigt. Vi kommer överens om den för ditt uppdrag." },
      { q: "Vad ska jag skicka i min första förfrågan?", a: "Berätta vem webbplatsen är till för, vad besökarna ska kunna göra och när du vill komma igång. Bifoga gärna en länk om du redan har en hemsida." }
    ],
    contactTitle: "Berätta om din hemsida", contactText: "Mejlknappen öppnar ditt e-postprogram med några frågor som hjälper dig att beskriva projektet. Du kan också ringa oss eller skriva direkt till hej@iboren.se."
  },
  en: {
    path: "/en/website-development", home: "/en", services: "/en/services", back: "All services",
    alternate: "/webbutveckling", alternateLabel: "Svenska",
    title: "Build your website with Iboren",
    eyebrow: "Website development · Södertälje",
    intro: "Iboren develops websites for individuals and businesses. Tell us what you want your website to do, and we will discuss its content, features, scope, timeline and price with you.",
    email: "Email about your website", call: "Call us", subject: "Website project enquiry",
    body: "Hello Iboren!\n\nI would like help with a website.\nPurpose and audience: \nPages and features needed: \nExisting website (if any): \nPreferred timeline: \nApproximate budget (optional): \n\nName and contact details: ",
    briefTitle: "What does your website need?",
    brief: ["What should visitors be able to do?", "Which pages and features do you need?", "Do you already have text, images, a domain or a website?", "When would you like to get started?"],
    processTitle: "From your idea to an agreed project",
    steps: [
      { title: "Describe your needs", text: "Email a short description or call us. You do not need a finished specification." },
      { title: "Discuss the scope", text: "We review the content, features and materials needed. Any ongoing costs and responsibility for hosting are discussed in the quote." },
      { title: "Agree on time and price", text: "The scope, timeline and price need to be agreed before work starts." }
    ],
    faqTitle: "Website development questions",
    faq: [
      { q: "How much does a website cost?", a: "The price depends on the content, number of pages and features. Describe your project so we can review what is needed for a quote." },
      { q: "How long does a project take?", a: "The timeline depends on the scope and which materials are ready. We agree on it for your particular project." },
      { q: "What should I include in my first enquiry?", a: "Tell us who the website is for, what visitors should be able to do and when you want to get started. Include a link if you already have a website." }
    ],
    contactTitle: "Tell us about your website", contactText: "The email button opens your email app with a few questions to help describe your project. You can also call us or write directly to hej@iboren.se."
  }
};

export default function WebsiteDevelopmentPage({ language }: { language: "sv" | "en" }) {
  const c = copy[language];
  const emailHref = `mailto:hej@iboren.se?subject=${encodeURIComponent(c.subject)}&body=${encodeURIComponent(c.body)}`;
  const schema = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Service", name: c.title, serviceType: language === "sv" ? "Webbutveckling" : "Website development",
        url: `https://iboren.se${c.path}`, description: c.intro,
        provider: { "@type": "Organization", "@id": "https://iboren.se/#organization", name: "Iboren", url: "https://iboren.se/", telephone: businessPhone.href.slice(4), email: "hej@iboren.se" }
      },
      {
        "@type": "BreadcrumbList", itemListElement: [
          { "@type": "ListItem", position: 1, name: "Iboren", item: `https://iboren.se${c.home}` },
          { "@type": "ListItem", position: 2, name: c.back, item: `https://iboren.se${c.services}` },
          { "@type": "ListItem", position: 3, name: c.title, item: `https://iboren.se${c.path}` }
        ]
      }
    ]
  };

  return (
    <main className="iboren-page-dark min-h-screen">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, "\\u003c") }} />
      <section className="py-16 md:py-24">
        <div className="luxe-container">
          <nav aria-label={language === "sv" ? "Sidnavigation" : "Page navigation"} className="mb-12 flex flex-wrap justify-between gap-4 text-sm font-bold text-gold">
            <Link href={c.services}>← {c.back}</Link>
            <Link href={c.alternate} hrefLang={language === "sv" ? "en" : "sv"}>{c.alternateLabel}</Link>
          </nav>
          <div className="grid gap-10 lg:grid-cols-[1.2fr_1fr] lg:items-center">
            <div>
              <p className="iboren-gold-accent text-xs font-bold uppercase tracking-[.2em]">{c.eyebrow}</p>
              <h1 className="display mt-5 text-5xl font-bold leading-tight text-porcelain [overflow-wrap:anywhere] md:text-7xl">{c.title}</h1>
              <p className="iboren-text-muted-dark mt-6 max-w-2xl text-lg leading-8">{c.intro}</p>
              <div className="mt-8 flex flex-wrap gap-3">
                <a href={emailHref} className="btn-primary"><Mail size={18} aria-hidden="true" />{c.email}</a>
                <a href={businessPhone.href} className="btn-secondary"><Phone size={18} aria-hidden="true" />{c.call}</a>
              </div>
            </div>
            <aside className="iboren-card-glass rounded-[2rem] p-6 md:p-8">
              <Monitor className="iboren-gold-accent mb-6" size={36} aria-hidden="true" />
              <h2 className="display text-3xl font-bold text-porcelain">{c.briefTitle}</h2>
              <ul className="mt-6 grid gap-5">
                {c.brief.map((item) => <li key={item} className="iboren-text-muted-dark flex gap-3 leading-7"><CheckCircle2 className="iboren-gold-accent mt-1 shrink-0" size={20} aria-hidden="true" />{item}</li>)}
              </ul>
            </aside>
          </div>
        </div>
      </section>
      <section className="iboren-section-dark py-16">
        <div className="luxe-container">
          <h2 className="display max-w-3xl text-4xl font-bold text-porcelain">{c.processTitle}</h2>
          <ol className="mt-8 grid gap-5 md:grid-cols-3">
            {c.steps.map((step, index) => <li key={step.title} className="iboren-card-glass rounded-[2rem] p-6"><p className="iboren-gold-accent text-sm font-bold">0{index + 1}</p><h3 className="mt-4 text-xl font-bold text-porcelain">{step.title}</h3><p className="iboren-text-muted-dark mt-4 leading-7">{step.text}</p></li>)}
          </ol>
        </div>
      </section>
      <section className="luxe-container max-w-4xl py-16">
        <h2 className="display text-4xl font-bold text-porcelain">{c.faqTitle}</h2>
        <div className="mt-8 grid gap-5">
          {c.faq.map((item) => <article key={item.q} className="iboren-card-glass rounded-2xl p-6"><h3 className="iboren-gold-accent text-lg font-bold">{item.q}</h3><p className="iboren-text-muted-dark mt-3 leading-7">{item.a}</p></article>)}
        </div>
        <div className="mt-10 border-t border-gold/20 pt-10">
          <h2 className="display text-4xl font-bold text-porcelain">{c.contactTitle}</h2>
          <p className="iboren-text-muted-dark mt-4 leading-7">{c.contactText}</p>
          <div className="mt-6 flex flex-wrap items-center gap-5"><a href={emailHref} className="btn-primary">{c.email}<ArrowRight size={18} aria-hidden="true" /></a><a href={businessPhone.href} className="iboren-gold-accent font-bold">{businessPhone.label}</a></div>
        </div>
      </section>
    </main>
  );
}
