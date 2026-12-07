"use client";

import { useState, type FormEvent } from "react";
import { signedContractWord } from "../../lib/onboarding/contractWord";
import type { ContractDownload, ContractSummary } from "../../lib/onboarding/model";
import { controlClass, secondaryClass, shortDate, userMessage, type OnboardingApi } from "./OnboardingGate";

type DecisionAction = "approveContract" | "withdrawContract" | "recordMutualContractEnd";
type RecordDecision = (action: DecisionAction, fields: Record<string, unknown>, success: string) => Promise<void>;

const decisions = {
  approveContract: {
    title: "Underteckna för arbetsgivaren",
    confirm: "Jag har rätt att företräda arbetsgivaren och undertecknar den här avtalsversionen.",
    success: "Arbetsgivarens underskrift har sparats.",
  },
  withdrawContract: {
    title: "Dra tillbaka förslaget",
    confirm: "Jag har kontrollerat att inget arbete har utförts och att det inte redan finns en bindande överenskommelse om arbetet.",
    success: "Förslaget har dragits tillbaka.",
  },
  recordMutualContractEnd: {
    title: "Registrera överenskommet avslut",
    confirm: "Arbetstagaren och arbetsgivaren har frivilligt kommit överens om avslutet, datumet och de angivna villkoren.",
    success: "Överenskommelsen om avslut har registrerats.",
  },
} satisfies Record<DecisionAction, { title: string; confirm: string; success: string }>;

export function contractStatus(contract: ContractSummary) {
  if (contract.closure?.kind === "mutual_end") return "Avslutat genom överenskommelse · " + contract.closure.effectiveOn;
  if (contract.closure) return "Förslaget har dragits tillbaka";
  if (contract.employerApproval) return "Undertecknat av båda parter";
  if (!contract.plannedStartAt) return contract.signedAt ? "Undertecknat " + shortDate(contract.signedAt) : "Ej undertecknat";
  if (Date.parse(contract.plannedStartAt) <= Date.now()) return "Planerad starttid har passerat";
  if (contract.signedAt) return "Undertecknat av arbetstagaren · väntar på arbetsgivaren";
  return "Avtalsförslag · väntar på arbetstagaren";
}

function ContractDecision({ contract, action, onDecision, busy }: {
  contract: ContractSummary; action: DecisionAction; onDecision: RecordDecision; busy: boolean;
}) {
  const { title, confirm, success } = decisions[action];
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    void onDecision(action, {
      contractId: contract.id, digest: contract.digest, confirmed: form.get("confirmed") === "on",
      signerName: form.get("name"), signerRole: form.get("role"), effectiveOn: form.get("effectiveOn"), details: form.get("details"),
    }, success);
  }
  return (
    <details className="rounded-lg border border-burgundy/15 p-2">
      <summary className="cursor-pointer py-2 text-sm font-bold text-burgundy">{title}</summary>
      <form className="space-y-2 py-2" onSubmit={submit}>
        {action === "approveContract" && <>
          {!contract.plannedStartAt && <p className="text-sm">Din underskrift får dagens datum. Arbetstagarens tidigare underskrift finns kvar.</p>}
          <label className="block text-sm font-bold">
            Namn på arbetsgivarens företrädare
            <input name="name" required maxLength={150} className={"mt-1 " + controlClass} />
          </label>
          <label className="block text-sm font-bold">
            Befattning
            <input name="role" required maxLength={80} placeholder="Till exempel företagsägare" className={"mt-1 " + controlClass} />
          </label>
        </>}
        {action === "recordMutualContractEnd" && <>
          <p className="text-sm">Spara arbetstagarens skriftliga godkännande tillsammans med originalavtalet.</p>
          <label className="block text-sm font-bold">
            Datum då anställningen upphör enligt överenskommelsen
            <input name="effectiveOn" type="date" required className={"mt-1 " + controlClass} />
          </label>
          <label className="block text-sm font-bold">
            Överenskomna villkor för eventuell ersättning och utbetalning
            <textarea name="details" rows={3} required maxLength={1000} className={"mt-1 " + controlClass} />
          </label>
        </>}
        <label className="flex items-start gap-2 text-sm">
          <input name="confirmed" required type="checkbox" className="mt-1" />
          {confirm}
        </label>
        <button type="submit" className={secondaryClass} disabled={busy}>{title}</button>
      </form>
    </details>
  );
}

export default function ContractHistory({ versions, api, employeeId, onDecision, deciding = false }: {
  versions: ContractSummary[]; api: OnboardingApi; employeeId?: string; onDecision?: RecordDecision; deciding?: boolean;
}) {
  const [opened, setOpened] = useState<{ version: number; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function open(id: string, download: boolean) {
    setBusy(true);
    setMessage("");
    try {
      const contract = await api<ContractDownload>("", {
        action: "downloadContract", employeeId, contractId: id,
      });
      if (!download) {
        setOpened(contract);
        return;
      }
      const logo = await fetch("/brand/iboren-contract-logo.png");
      if (!logo.ok) throw new Error("Iborens logotyp kunde inte laddas. Försök igen.");
      const url = URL.createObjectURL(signedContractWord(contract, new Uint8Array(await logo.arrayBuffer())));
      const link = document.createElement("a");
      link.href = url;
      link.download = `anstallningsavtal-v${contract.version}.docx`;
      document.body.append(link);
      try {
        link.click();
      } finally {
        link.remove();
        setTimeout(() => URL.revokeObjectURL(url), 30_000);
      }
    } catch (error) {
      setMessage(userMessage(error));
    } finally {
      setBusy(false);
    }
  }

  if (!versions.length) return null;
  return (
    <div className="mt-4">
      <h3 className="font-bold">Avtalsversioner</h3>
      <ul className="mt-2 space-y-2">
        {versions.map((contract, index) => (
          <li className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-cream p-3" key={contract.id}>
            <div>
              <p className="text-sm font-bold">Version {contract.version}</p>
              <p className="text-xs text-ink/80">{contractStatus(contract)}</p>
              {contract.plannedStartAt && <p className="text-xs">Planerad start {new Date(contract.plannedStartAt).toLocaleString("sv-SE", {
                timeZone: "Europe/Stockholm", dateStyle: "medium", timeStyle: "short",
              })}</p>}
              {contract.employerApproval && <p className="text-xs">Arbetsgivarens underskrift: {contract.employerApproval.name}
                {contract.employerApproval.role ? ", " + contract.employerApproval.role : ""} · {shortDate(contract.employerApproval.recordedAt)}</p>}
              {contract.closure?.kind === "mutual_end" && <p className="whitespace-pre-wrap break-words text-sm">{contract.closure.details}</p>}
            </div>
            {contract.signedAt && (employeeId || !contract.plannedStartAt || contract.employerApproval) && (
              <div className="flex flex-wrap gap-2">
                <button type="button" className={secondaryClass} disabled={busy} onClick={() => open(contract.id, false)}>Visa undertecknat</button>
                <button type="button" className={secondaryClass} disabled={busy} onClick={() => open(contract.id, true)}>Ladda ner Word</button>
              </div>
            )}
            {onDecision && !contract.closure && (
              <div className="grid w-full gap-2">
                {index === 0 && contract.signedAt && !contract.employerApproval &&
                  (!contract.plannedStartAt || Date.parse(contract.plannedStartAt) > Date.now()) &&
                  <ContractDecision action="approveContract" contract={contract} busy={deciding} onDecision={onDecision} />}
                {!contract.employerApproval && (contract.plannedStartAt || !contract.signedAt) &&
                  <ContractDecision action="withdrawContract" contract={contract} busy={deciding} onDecision={onDecision} />}
                {contract.signedAt &&
                  <ContractDecision action="recordMutualContractEnd" contract={contract} busy={deciding} onDecision={onDecision} />}
              </div>
            )}
          </li>
        ))}
      </ul>
      {opened && (
        <div className="mt-3">
          <button type="button" className={secondaryClass} onClick={() => setOpened(null)}>Stäng avtal</button>
          <pre className="mt-2 whitespace-pre-wrap break-words rounded-xl bg-cream p-4 font-sans text-sm leading-relaxed">{opened.text}</pre>
        </div>
      )}
      {message && <p role="alert" className="mt-2 text-sm text-burgundy">{message}</p>}
    </div>
  );
}
