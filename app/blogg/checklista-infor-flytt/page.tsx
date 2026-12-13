import { publicPageMetadata } from "../../lib/siteMetadata";
import type { Metadata } from "next";
import Link from "next/link";
import { quotePriceHref, quoteRequestHref } from "../../lib/quoteRequest";

export const metadata: Metadata = publicPageMetadata("/blogg/checklista-infor-flytt", {
  title: "Checklista inför flyttstädning – från offert till nycklar | Iboren",
  description: "Planera flyttstädningen före besiktning och nyckelöverlämning. Se vilka uppgifter du behöver för att beräkna pris och be om offert utan konto.",
});

const context = { service: "Flyttstädning" };
const items = [
  ["Bestäm när städningen kan börja", "När är bostaden tömd? Skriv också när besiktningen börjar och när du behöver lämna nycklarna."],
  ["Beskriv bostaden", "Ange yta, antal rum och badrum. Berätta om möbler står kvar eller om några ytor behöver extra arbete."],
  ["Kontrollera vad som ska ingå", "Jämför hyresvärdens eller köparens krav med offerten. Ange om du behöver hjälp med fönster, ugn, kyl och frys eller balkong."],
  ["Planera tillträdet", "Ange våningsplan, hiss och möjlighet att parkera. Kom överens om hur nycklarna lämnas över. Skriv inte portkoder i förfrågan."]
];

export default function Page() {
  return (
    <main className="iboren-page-dark min-h-screen">
      <article className="luxe-container max-w-4xl py-24">
        <Link href="/blogg" className="iboren-gold-accent mb-10 inline-flex text-sm font-bold">← Städguide</Link>
        <p className="eyebrow">Checklista</p>
        <h1 className="display mt-4 text-4xl font-bold leading-tight text-porcelain sm:text-6xl">Checklista inför flyttstädning</h1>
        <p className="iboren-text-muted-dark mt-7 text-lg leading-8">
          Börja med tiden för nyckelöverlämningen och planera bakåt. Se prisexempel för{" "}
          <Link href="/flyttstadning-sodertalje" className="iboren-gold-accent font-bold underline underline-offset-4">flyttstädning i Södertälje</Link>{" "}
          eller <Link href="/flyttstadning-stockholm" className="iboren-gold-accent font-bold underline underline-offset-4">flyttstädning i Stockholm</Link>.
        </p>
        <ol className="mt-8 grid gap-5">
          {items.map(([heading, text], index) => (
            <li key={heading}>
              <h2 className="font-bold text-porcelain">{index + 1}. {heading}</h2>
              <p className="iboren-text-muted-dark mt-1 leading-7">{text}</p>
            </li>
          ))}
        </ol>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <Link href={quotePriceHref("sv", context)} className="btn-primary">Beräkna pris</Link>
          <Link href={quoteRequestHref("sv", context)} className="btn-secondary">Be om offert utan konto</Link>
        </div>
      </article>
    </main>
  );
}
