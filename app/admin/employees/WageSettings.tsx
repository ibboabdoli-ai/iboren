"use client";
import { useEffect, useState, type FormEvent } from "react";
import { proposedWages, type WageVersion } from "../../lib/wageTerms";
import { panelClass, controlClass, actionClass, userMessage, type OnboardingApi } from "../../components/onboarding/OnboardingGate";

const rateFields = [
  ["weekday", "Vardag (kr/tim)"],
  ["weekend_holiday", "Helg och vanlig helgdag (kr/tim)"],
  ["major_holiday", "Storhelg (kr/tim)"],
  ["holiday_percent", "Semester enligt procentregeln (%)"],
] as const;

export default function WageSettings({ employeeId, api }: { employeeId: string; api: OnboardingApi }) {
  const [last, setLast] = useState<WageVersion | null | undefined>(undefined);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let current = true;
    api<WageVersion | null>("?employeeId=" + employeeId + "&view=wages").then(v => { if (current) setLast(v); }).catch(e => { if (current) setMessage(userMessage(e)); });
    return () => { current = false; };
  }, [employeeId, api]);
  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const rates = Object.fromEntries(Object.keys(proposedWages).map(key => [key, Number(form.get(key))]));
    setBusy(true);
    setMessage("");
    try {
      const row = await api<WageVersion>("", {
        action: "approveWages", employeeId, ...rates, effective_from: form.get("effective_from"),
        pay_frequency: form.get("pay_frequency"), pay_terms: form.get("pay_terms"), approved: form.has("approved")
      });
      setLast(row);
      setMessage("Löneversionen har godkänts.");
    } catch (error) {
      setMessage(userMessage(error));
    } finally {
      setBusy(false);
    }
  }
  return <details className={panelClass}><summary className="cursor-pointer font-bold">Timlön och utbetalning</summary>
    {last === undefined && !message && <p role="status">Laddar lönevillkor…</p>}
    {last !== undefined && <form key={last?.id ?? "proposal"} onSubmit={save} className="mt-3 grid gap-3 sm:grid-cols-2">
      <p className="sm:col-span-2">{last ? "Senast godkända villkor från " + last.effective_from : "Förslag – inga lönevillkor är godkända."} Ange giltighetsdatum för den nya versionen.</p>
      {rateFields.map(([key, label]) => <label key={key}>{label}
        <input required className={controlClass} name={key} type="number" step="0.01" min={key === "holiday_percent" ? 12 : 0.01} max={key === "holiday_percent" ? 100 : 99999999} defaultValue={(last ?? proposedWages)[key]} /></label>)}
      <label>Gäller från<input required type="date" name="effective_from" className={controlClass} /></label>
      <label>Lönefrekvens<select required name="pay_frequency" defaultValue={last?.pay_frequency ?? ""} className={controlClass}>
        <option value="">Välj enligt överenskommelse</option><option value="weekly">Veckovis</option><option value="monthly">Månadsvis</option></select></label>
      <label>Löneperiod och utbetalningsdag<input required minLength={4} maxLength={250} name="pay_terms" defaultValue={last?.pay_terms} className={controlClass} /></label>
      <label className="sm:col-span-2"><input required type="checkbox" name="approved" /> Jag godkänner dessa villkor för denna medarbetares erbjudanden. Semester hanteras separat enligt gällande villkor.</label>
      <button disabled={busy} className={actionClass}>Godkänn löneversion</button>
    </form>}{message && <p role="status">{message}</p>}</details>;
}
