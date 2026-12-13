import { publicPageMetadata } from "../lib/siteMetadata";
import type { Metadata } from "next";
import LocalServicePage from "../LocalServicePage";
import Link from "next/link";
import { formatSek } from "../lib/pricingCalculator";
import { quotePriceHref, quoteRequestHref } from "../lib/quoteRequest";
import { windowCleaningExamples } from "../lib/windowCleaningExamples";

const context = { service: "Fönsterputs", area: "Södertälje" };
const smallExample = windowCleaningExamples[0].estimate;

const faq = [
  { q: "Vad kostar fönsterputs i Södertälje?", a: `Ett exempel med 8 fönster på båda sidor är ${formatSek(smallExample.afterRut)} efter RUT, eller ${formatSek(smallExample.beforeRut)} före RUT, inklusive moms per besök. Exemplet gäller normalt skick, markplan, normal åtkomst och parkering, utan tillval eller tidsrelaterade tillägg. Antal fönster, fönstertyp, skick och åtkomst påverkar offerten. Vi stämmer av slutpriset innan du tackar ja till offerten.` },
  { q: "Putsar ni insidan, utsidan eller båda sidor?", a: "Du kan välja endast insida, endast utsida eller båda sidor i prisberäknaren. Beskriv spröjs, mellanglas och fönster som behöver öppnas på ett särskilt sätt i meddelandet. Vi stämmer av vilka glasytor som ska putsas innan uppdraget bekräftas." },
  { q: "Ingår inglasad balkong och svåråtkomliga fönster?", a: "Inglasad balkong ingår inte i prisexemplen. Du kan ange liten eller stor inglasad balkong i förfrågan. Höga eller svåråtkomliga fönster behöver bedömas separat innan vi kan bekräfta omfattning och pris." },
  { q: "Gäller RUT för fönsterputs?", a: "Fönsterputs i hemmet kan ge RUT-avdrag med upp till 50 procent av godkänd arbetskostnad om du uppfyller Skatteverkets villkor och har avdrag kvar. Material, resor och andra kostnader ger inget RUT-avdrag. Prisexemplen förutsätter att arbetskostnaden är avdragsgill." },
  { q: "Kan jag be om offert utan konto?", a: "Ja. Välj fönsterputs och Södertälje, ange antal fönster, vilka sidor som ska putsas och önskat datum. Du kan skicka en förfrågan utan att skapa konto. Vi kontrollerar uppgifterna och tillgängligheten innan vi bekräftar pris och tid." },
  { q: "Kan fönsterputs kombineras med hemstädning?", a: "Ja, ange fönsterputs som tillval till hemstädning eller beskriv kombinationen i förfrågan. Prisexemplen här gäller fönsterputs som egen tjänst. Ett kombinerat uppdrag får en offert utifrån den överenskomna omfattningen." }
];

export const metadata: Metadata = publicPageMetadata("/fonsterputs-sodertalje", {
  title: "Fönsterputs i Södertälje – Pris för 8 och 20 fönster | Iboren",
  description: `Vad kostar fönsterputs i Södertälje? Exempel för 8 fönster på båda sidor är ${formatSek(smallExample.afterRut)} efter RUT på markplan utan tillval. Beräkna ditt pris och be om offert.`,
  keywords: ["fönsterputs Södertälje", "fönsterputs priser Södertälje", "putsa fönster Södertälje"],
});

export default function Page() {
  return (
    <LocalServicePage
      city="Södertälje" service="Fönsterputs" slug="fonsterputs-sodertalje" title="Fönsterputs i Södertälje"
      titleSizeClassName="text-[clamp(2.35rem,8vw,3.75rem)] md:text-6xl xl:text-7xl"
      description="Fönsterputs i Södertälje med prisexempel före och efter RUT, val av insida, utsida eller båda sidor och förfrågan utan konto."
      intro="Jämför priset för 8 och 20 fönster. Välj insida, utsida eller båda sidor när du räknar på dina egna fönster."
      leadPriceExample={`8 fönster på båda sidor, ${formatSek(smallExample.afterRut)} efter RUT eller ${formatSek(smallExample.beforeRut)} före RUT, inklusive moms. Gäller markplan, normalt skick och enkel åtkomst utan tillval.`}
      priceText="Antal fönster, vilka sidor vi putsar och hur vi kommer åt glaset påverkar priset. Se även exemplet med 20 fönster längre ner."
      bullets={["Välj insida, utsida eller båda sidor", "Prisexempel före och efter RUT", "Förfrågan utan konto", "Pris och tid stäms av innan du tackar ja"]}
      included={["Putsning av de glasytor vi har kommit överens om", "Avstämning av fönstertyp, antal, våningsplan och åtkomst", "Separat bedömning av spröjs, mellanglas och inglasad balkong", "Möjlighet att kombinera med hemstädning efter överenskommelse"]}
      faq={faq}
    >
      <section className="iboren-section-dark py-16" aria-labelledby="fonsterputs-prisexempel">
        <div className="luxe-container max-w-4xl">
          <p className="iboren-gold-accent text-[11px] font-bold uppercase tracking-[.38em]">Prisexempel</p>
          <h2 id="fonsterputs-prisexempel" className="scroll-mt-28 display mt-3 text-4xl font-bold text-porcelain md:text-6xl">Vad kostar det att putsa fönstren?</h2>
          <p className="iboren-text-muted-dark mt-5 leading-8">Exemplen kommer från vår prisberäknare och gäller fönsterputs som egen tjänst, på båda sidor. Alla belopp är inklusive moms per besök.</p>
          <div className="mt-8 grid gap-5 sm:grid-cols-2">
            {windowCleaningExamples.map(({ windows, estimate }) => (
              <article key={windows} className="iboren-card-glass rounded-[2rem] p-6">
                <h3 className="iboren-gold-accent text-lg font-bold">{windows} fönster, båda sidor</h3>
                <p className="mt-4 text-4xl font-bold text-porcelain">{formatSek(estimate.afterRut)}</p>
                <p className="iboren-text-muted-dark mt-2">per besök efter RUT</p>
                <p className="iboren-text-muted-dark mt-4 text-sm">{formatSek(estimate.beforeRut)} före RUT</p>
              </article>
            ))}
          </div>
          <p className="iboren-text-muted-dark mt-6 text-sm leading-7">Förutsättningar: normalt skick, markplan, normal åtkomst och parkering. Ingen inglasad balkong, inga tillval, inget kort varsel eller helg-/kvällstillägg. Exemplen räknar inte med separata material-, rese- eller andra avgifter. Eventuella sådana kostnader och särskilda fönstertyper stäms av i offerten innan bokning.</p>
          <p className="iboren-text-muted-dark mt-4 text-sm leading-7">RUT förutsätter att du uppfyller villkoren och har avdrag kvar. Endast godkänd arbetskostnad ger avdrag. Läs <a href="https://www.skatteverket.se/privat/fastigheterochbostad/rotarbeteochrutarbete/safungerarrutavdraget.html" className="iboren-gold-accent underline underline-offset-4">Skatteverkets villkor för RUT</a>.</p>
          <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <Link href={quotePriceHref("sv", context)} className="btn-primary">Beräkna mitt pris</Link>
            <Link href={quoteRequestHref("sv", context)} className="btn-secondary">Be om offert utan konto</Link>
          </div>
        </div>
      </section>
      <section className="iboren-page-dark py-16" aria-labelledby="fonsterputs-forberedelser">
        <div className="luxe-container max-w-4xl">
          <h2 id="fonsterputs-forberedelser" className="display text-4xl font-bold text-porcelain md:text-6xl">Det här behöver vi veta.</h2>
          <ol className="iboren-text-muted-dark mt-6 list-decimal space-y-3 pl-5 leading-7">
            <li>Räkna fönstren och välj insida, utsida eller båda sidor.</li>
            <li>Beskriv spröjs, mellanglas, inglasad balkong eller fönster som är svåra att nå.</li>
            <li>Ange önskat datum, våningsplan, hiss, parkering och hur vi får tillträde.</li>
            <li>Vi kommer överens om pris och tid. Inför besöket, frigör plats vid fönstren och flytta ömtåliga föremål.</li>
          </ol>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link href={quoteRequestHref("sv", context)} className="btn-primary">Be om offert utan konto</Link>
            <a href="tel:+46760354141" className="btn-secondary">Ring 076-035 41 41</a>
          </div>
          <p className="iboren-text-muted-dark mt-8 leading-7">Behöver du även hjälp inomhus? Läs om <Link href="/hemstadning-sodertalje" className="iboren-gold-accent underline underline-offset-4">hemstädning i Södertälje</Link>. Ska du flytta finns information om <Link href="/flyttstadning-sodertalje" className="iboren-gold-accent underline underline-offset-4">flyttstädning i Södertälje</Link>.</p>
        </div>
      </section>
    </LocalServicePage>
  );
}
