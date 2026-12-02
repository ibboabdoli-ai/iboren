"use client";

import Image from "next/image";
import { useId } from "react";
import { suppliesCopy, suppliesFeeSek, type SuppliesChoice } from "../lib/cleaningSupplies";

export default function SuppliesCards({ lang, value, onChange }: {
  lang: "sv" | "en";
  value: string;
  onChange: (choice: SuppliesChoice) => void;
}) {
  const name = useId();
  const copy = suppliesCopy[lang];
  return <fieldset className="min-w-0">
    <legend className="mb-3 text-base font-bold text-porcelain">{copy.title}</legend>
    <div className="grid gap-3 sm:grid-cols-2">
      {(["customer", "iboren"] as const).map(choice => <label key={choice}
        className={`relative cursor-pointer overflow-hidden rounded-2xl border bg-night text-porcelain focus-within:ring-2 focus-within:ring-gold ${value === choice ? "border-gold ring-1 ring-gold" : "border-porcelain/25"}`}>
        <Image src={`/supplies/${choice}.webp`} width={640} height={320} sizes="(max-width: 640px) 90vw, 320px" alt="" className="h-28 w-full object-cover" />
        <input type="radio" name={name} value={choice} required checked={value === choice} onChange={() => onChange(choice)}
          className="absolute right-3 top-3 h-5 w-5 accent-burgundy" />
        <span className="grid gap-1 p-4"><strong>{copy[choice]}</strong>
          <span className="text-sm">{choice === "customer" ? copy.customerDetail : copy.iborenDetail}</span>
          <strong className="text-gold">+ {choice === "iboren" ? suppliesFeeSek : 0} {lang === "sv" ? "kr" : "SEK"}{choice === "iboren" && (lang === "sv" ? " per besök" : " per visit")}</strong>
        </span>
      </label>)}
    </div>
    <p className="mt-2 text-xs text-porcelain/80">{copy.ppe}</p>
  </fieldset>;
}
