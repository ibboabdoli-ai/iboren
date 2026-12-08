import Link from "next/link";
import { ArrowRight, Monitor } from "lucide-react";

export default function WebsiteServiceLink({ language = "sv" }: { language?: "sv" | "en" }) {
  const english = language === "en";
  return (
    <aside className="iboren-card-glass mt-8 flex flex-col gap-6 rounded-[2rem] p-6 md:flex-row md:items-center md:justify-between md:p-8">
      <div>
        <p className="iboren-gold-accent flex items-center gap-3 text-sm font-bold"><Monitor size={22} aria-hidden="true" />{english ? "Website development" : "Webbutveckling"}</p>
        <h2 className="display mt-3 text-3xl font-bold text-porcelain">{english ? "Iboren also builds websites." : "Iboren bygger också webbplatser."}</h2>
        <p className="iboren-text-muted-dark mt-3 max-w-2xl leading-7">{english ? "Describe your project. We discuss content, features, timeline and price with you." : "Beskriv ditt projekt. Vi går igenom innehåll, funktioner, tid och pris med dig."}</p>
      </div>
      <Link href={english ? "/en/website-development" : "/webbutveckling"} className="btn-secondary shrink-0">{english ? "Explore website development" : "Läs om webbutveckling"}<ArrowRight size={18} aria-hidden="true" /></Link>
    </aside>
  );
}
