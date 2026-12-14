"use client";

import { ArrowRight, Calculator, ChevronDown, CircleCheck, Percent, Phone } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { businessPhone } from "../../lib/businessContact";
import "./home.css";

const topics = [
  {
    Icon: Percent,
    sv: ["RUT-avdrag", "Avdraget gäller normalt upp till 50 % av godkänd arbetskostnad. Material och resor ingår inte. Du behöver uppfylla Skatteverkets villkor och ha RUT kvar."],
    en: ["RUT deduction", "The deduction normally covers up to 50% of eligible labour costs. Materials and travel are excluded. You must meet the Swedish Tax Agency’s conditions and have RUT allowance left."],
  },
  {
    Icon: Calculator,
    sv: ["Pris direkt online", "Välj tjänst och fyll i uppgifterna i kalkylatorn. Du ser en uppskattning direkt. Vi bekräftar slutpriset med dig före bokning."],
    en: ["Online estimate", "Choose a service and fill in the calculator for an instant estimate. We confirm the final price with you before booking."],
  },
  {
    Icon: CircleCheck,
    sv: ["Ej bindande förfrågan", "Vi går igenom din förfrågan och återkommer med tid och pris. Inget bokas innan vi har kommit överens."],
    en: ["Non-binding request", "We review your request and get back to you with a time and price. Nothing is booked until we agree."],
  },
];

type Props = { image: string; language?: "sv" | "en" };

export default function HomeHero({ image, language = "sv" }: Props) {
  const en = language === "en";
  return (
    <section id="top" className="home-intro" aria-labelledby="home-title">
      <div className="home-cover">
        <Image src={image} alt="" fill priority fetchPriority="high" sizes="100vw" className="object-cover" />
        <div className="luxe-container">
          <div className="home-copy">
            <p className="home-kicker">{en ? "For homes and businesses" : "För hem och företag"}</p>
            <h1 id="home-title" className="display">
              {en ? "Cleaning in" : "Städning i"} Södertälje <em>&amp; Stockholm</em>
            </h1>
            <p className="home-lead">
              {en
                ? "Home, move-out and office cleaning, plus window cleaning. Get an estimate without an account."
                : "Hemstädning, flyttstädning, kontorsstädning och fönsterputs. Se ditt prisförslag utan att skapa konto."}
            </p>
            <div className="home-hero-actions">
              <Link href={en ? "/en/prices#price-calculator" : "/priser#pris-kalkylator"} data-site-analytics-event="quote_cta_click" className="btn-primary">
                {en ? "Calculate price" : "Beräkna pris"} <ArrowRight size={18} aria-hidden="true" />
              </Link>
              <Link href={en ? "/en/boka-utan-konto" : "/boka-utan-konto"} data-site-analytics-event="booking_cta_click" className="btn-secondary">
                {en ? "Send request" : "Skicka förfrågan"}
              </Link>
            </div>
            <a href={businessPhone.href} className="home-phone">
              <Phone size={16} aria-hidden="true" /> {en ? "Call" : "Ring"} {businessPhone.label}
            </a>
          </div>
        </div>
      </div>
      <div className="home-facts">
        <div className="luxe-container">
          {topics.map(({ Icon, ...labels }) => {
            const [label, answer] = labels[language];
            return (
              <details key={label} name="home-facts">
                <summary>
                  <Icon size={20} aria-hidden="true" />{label}<ChevronDown size={16} aria-hidden="true" />
                </summary>
                <p>{answer}</p>
              </details>
            );
          })}
        </div>
      </div>
    </section>
  );
}
