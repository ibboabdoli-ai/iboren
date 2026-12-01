"use client";

import type { User } from "@supabase/supabase-js";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight, Phone } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { businessPhone } from "../../lib/businessContact";

const trustBadges = [
  {
    label: "RUT-avdrag",
    explanation:
      "RUT-avdrag gäller normalt för upp till 50% av godkänd arbetskostnad. Det gäller inte material, resor eller andra kostnader och förutsätter att kunden uppfyller Skatteverkets villkor och har RUT kvar.",
  },
  {
    label: "Prisindikation online",
    explanation:
      "Prisindikationen hjälper dig att få en uppskattning baserad på tjänst, storlek och uppgifter du fyller i. Slutligt pris bekräftas innan bokningen blir bindande.",
  },
  {
    label: "Ej bindande förfrågan",
    explanation:
      "När du skickar en förfrågan är den inte bindande. Iboren återkommer med bekräftelse innan något uppdrag bokas.",
  },
];

type Props = {
  user: User | null;
  image: string;
};

export default function HomeHero({ user, image }: Props) {
  const [activeBadge, setActiveBadge] = useState<string | null>(null);
  const reduceMotion = useReducedMotion();
  const activeTrustBadge = trustBadges.find((badge) => badge.label === activeBadge);

  return (
    <section id="top" className="relative grid min-h-screen place-items-center overflow-hidden px-5 pt-28 text-center lg:justify-items-start lg:px-[8vw] lg:text-left">
      <Image src={image} alt="Rent hem" fill priority sizes="100vw" className="object-cover" />
      <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(2,5,4,.58),rgba(2,5,4,.16)_48%,rgba(2,5,4,.62)),radial-gradient(circle_at_center,transparent_0_38%,rgba(0,0,0,.34)_100%)]" />
      <motion.div
        className="relative z-10 mx-auto max-w-6xl lg:mx-0 lg:pr-16"
        initial={reduceMotion ? false : { opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: reduceMotion ? 0 : 0.45, ease: [0.22, 1, 0.36, 1] }}
      >
        <p className="text-[11px] font-bold uppercase tracking-[0.36em] text-gold/90 md:tracking-[0.44em]">Södertälje · Stockholm · RUT-avdrag</p>
        <h1 className="display mx-auto mt-5 max-w-[11ch] text-[clamp(3.2rem,10vw,7.5rem)] font-normal uppercase leading-[.9] tracking-[.01em] text-porcelain md:mt-6 md:leading-[.86] lg:mx-0 lg:max-w-[15ch] lg:text-[clamp(4.25rem,6.6vw,6.5rem)]">Städning i Södertälje & Stockholm</h1>
        <p className="mx-auto mt-6 max-w-3xl text-base font-semibold leading-7 text-porcelain/88 md:mt-7 md:text-2xl md:leading-8 lg:mx-0 lg:max-w-2xl">Hemstädning, flyttstädning, kontorsstädning och fönsterputs. Beräkna pris online och skicka en ej bindande förfrågan.</p>
        {user && <p className="mt-5 inline-flex rounded-full border border-gold/25 bg-night/50 px-4 py-2 text-sm font-bold text-gold">Inloggad som {user.email}</p>}
        <motion.div
          className="home-hero-actions mt-5 flex flex-wrap items-center justify-center gap-3 md:mt-7 lg:justify-start"
          whileHover={reduceMotion ? undefined : { y: -2 }}
          transition={{ duration: 0.2 }}
        >
          <Link href="/priser#pris-kalkylator" data-site-analytics-event="quote_cta_click" className="btn-primary">Beräkna pris <ArrowUpRight size={17} aria-hidden="true" /></Link>
          <Link href="/boka-utan-konto" data-site-analytics-event="booking_cta_click" className="btn-secondary">Skicka förfrågan</Link>
        </motion.div>
        <div className="mt-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-sm font-semibold text-porcelain lg:justify-start">
          <span>Ingen inloggning behövs.</span>
          <a href={businessPhone.href} className="inline-flex min-h-11 items-center gap-2 underline underline-offset-4">
            <Phone size={15} aria-hidden="true" /> Ring {businessPhone.label}
          </a>
        </div>
        <div className="mt-7 flex flex-wrap items-center justify-center gap-2 md:mt-8 lg:justify-start">
          {trustBadges.map((badge) => {
            const isActive = activeBadge === badge.label;

            return (
              <button
                key={badge.label}
                type="button"
                aria-expanded={isActive}
                aria-controls="hero-trust-explanation"
                onClick={() => setActiveBadge(isActive ? null : badge.label)}
                className={`cursor-pointer rounded-full border px-3 py-2 text-[10px] font-bold uppercase tracking-[.16em] text-gold backdrop-blur-md transition hover:border-gold/55 hover:bg-gold/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2 focus-visible:ring-offset-night md:px-4 md:text-xs md:tracking-[.18em] ${
                  isActive ? "border-gold/60 bg-gold/20 shadow-[0_0_28px_rgba(216,164,111,.18)]" : "border-gold/25 bg-night/45"
                }`}
              >
                {badge.label}
              </button>
            );
          })}
        </div>
        {activeTrustBadge && (
          <div
            id="hero-trust-explanation"
            aria-live="polite"
            className="mx-auto mt-3 max-w-2xl rounded-2xl border border-gold/25 bg-night/85 px-4 py-3 text-left text-xs leading-5 text-porcelain/85 shadow-[0_18px_55px_rgba(0,0,0,.28)] backdrop-blur-xl md:px-5 md:py-4 md:text-sm md:leading-6 lg:mx-0"
          >
            <span className="font-bold text-gold">{activeTrustBadge.label}:</span>{" "}
            {activeTrustBadge.explanation}
          </div>
        )}
        <div className="mt-8 inline-flex items-center gap-4 text-[11px] font-bold uppercase tracking-[0.32em] text-gold/75 before:h-px before:w-10 before:bg-gold/40 after:h-px after:w-10 after:bg-gold/40 md:mt-10">Se före och efter</div>
      </motion.div>
    </section>
  );
}
