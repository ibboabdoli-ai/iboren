import { publicPageMetadata } from "../../lib/siteMetadata";
import type { Metadata } from "next";
import ServicePage from "../ServicePage";
import Link from "next/link";
import FaqStructuredData from "../../FaqStructuredData";
import { quoteRequestHref } from "../../lib/quoteRequest";

export const metadata: Metadata = publicPageMetadata("/tjanster/storstadning", {
  title: "Storstädning i Södertälje & Stockholm – Offert | Iboren",
  description: "Behöver hemmet en grundligare städning? Be om offert på storstädning i Södertälje eller Stockholm. Omfattning, tid och slutpris bekräftas före bokning.",
});

const faq = [
  { question: "När passar storstädning?", answer: "Storstädning passar när hemmet behöver en grundligare genomgång än löpande hemstädning. Beskriv vilka rum och moment som behöver extra tid, så kan omfattningen anpassas." },
  { question: "Vad kostar storstädning?", answer: "Priset beror på bostadens yta, skick, antal rum och önskade moment. Använd prisberäkningen som uppskattning och beskriv behoven i förfrågan. Iboren bekräftar omfattning och slutpris innan bokningen blir bindande." },
  { question: "Kan jag boka storstädning i Södertälje eller Stockholm?", answer: "Ja, du kan skicka en förfrågan för Södertälje eller Stockholm. Ange område, bostadens storlek och önskat datum. Förfrågan är inte en bekräftad bokning; tillgänglighet och upplägg bekräftas först." },
  { question: "Ingår fönsterputs eller flyttstädning?", answer: "Fönsterputs och flyttstädning är separata tjänster. Ange om du även behöver fönsterputs. Om bostaden ska lämnas över efter en flytt, välj flyttstädning så att förfrågan gäller rätt omfattning." },
];

export default function Page() {
  const intro = "Storstädning i Södertälje och Stockholm för hem som behöver en mer omfattande genomgång än vanlig hemstädning. Berätta om bostadens yta, skick och vilka rum som behöver extra omsorg. Vi kommer överens om omfattning, tid och slutpris innan bokningen blir bindande.";
  const schema = { '@context':'https://schema.org', '@type':'Service', name:'Storstädning i Södertälje och Stockholm', serviceType:'Storstädning', description:intro, url:'https://iboren.se/tjanster/storstadning', provider:{'@id':'https://iboren.se/#organization'}, areaServed:['Södertälje','Stockholm'].map(name=>({'@type':'City',name})) };
  return <><FaqStructuredData items={faq.map(item=>({q:item.question,a:item.answer}))}/><script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(schema).replace(/</g,'\\u003c')}}/><ServicePage service={{ title: "Storstädning", intro, priceText: "Priset beror på yta, skick, antal rum och vilka moment som ska ingå. Beskriv behovet för en offert med tydlig omfattning.", included: ["Genomgång av bostadens rum och behov", "Kök och badrum enligt överenskommen omfattning", "Extra detaljer som du anger i förfrågan", "Överenskommet pris innan start"], faq }}>
    <section className="py-16"><div className="luxe-container max-w-4xl"><h2 className="display text-4xl font-bold text-porcelain">Välj område och beskriv ditt hem</h2><p className="iboren-text-muted-dark mt-5 leading-8">Ange yta, antal rum, badrum och eventuella svåråtkomliga ytor. Skriv vilka moment som är viktigast och om bostaden är möblerad, så att förfrågan ger ett tydligt underlag.</p><div className="mt-6 flex flex-col gap-4 sm:flex-row">{['Södertälje','Stockholm'].map(area=><Link className="btn-primary" key={area} href={quoteRequestHref('sv',{service:'Storstädning',area})}>Begär offert i {area}</Link>)}</div><p className="iboren-text-muted-dark mt-8 leading-8">Behöver du i stället återkommande hjälp? Läs om <Link className="text-gold underline" href="/hemstadning-sodertalje">hemstädning i Södertälje</Link>. Inför en flytt finns <Link className="text-gold underline" href="/flyttstadning-stockholm">flyttstädning i Stockholm</Link>, och för glasytor <Link className="text-gold underline" href="/fonsterputs-sodertalje">fönsterputs i Södertälje</Link>.</p><a className="mt-5 inline-block text-gold underline" href="tel:+46760354141">Frågor? Ring 076-035 41 41</a></div></section>
  </ServicePage></>;
}
