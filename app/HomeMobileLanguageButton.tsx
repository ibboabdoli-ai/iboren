import Link from "next/link";

export default function HomeMobileLanguageButton({ language }: { language: "sv" | "en" }) {
  const isEnglish = language === "en";
  return (
    <Link
      id="iboren-home-mobile-language-button"
      href={isEnglish ? "/" : "/en"}
      aria-label={isEnglish ? "Byt till svenska" : "Switch to English"}
      lang={isEnglish ? "sv" : "en"}
      className="ml-auto mr-2 grid h-11 min-w-11 shrink-0 place-items-center rounded-full border border-gold/25 bg-night/80 px-3 text-xs font-black uppercase tracking-[.14em] text-porcelain/80 shadow-xl backdrop-blur xl:hidden"
    >
      {isEnglish ? "SV" : "EN"}
    </Link>
  );
}
