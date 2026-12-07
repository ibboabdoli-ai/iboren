"use client";

import { useState } from "react";
import { signedContractWord } from "../../lib/onboarding/contractWord";
import type { ContractSummary } from "../../lib/onboarding/model";
import { secondaryClass, shortDate, userMessage, type OnboardingApi } from "./OnboardingGate";

export default function ContractHistory({ versions, api, employeeId }: { versions: ContractSummary[]; api: OnboardingApi; employeeId?: string }) {
  const [opened, setOpened] = useState<{ version: number; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function open(id: string, download: boolean) {
    setBusy(true);
    setMessage("");
    try {
      const contract = await api<{ version: number; text: string }>("", {
        action: "downloadContract", employeeId, contractId: id,
      });
      if (!download) {
        setOpened(contract);
        return;
      }
      const url = URL.createObjectURL(signedContractWord(contract.text));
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
        {versions.map((contract) => (
          <li className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-cream p-3" key={contract.id}>
            <div>
              <p className="text-sm font-bold">Version {contract.version}</p>
              <p className="text-xs text-ink/80">{contract.signedAt ? "Undertecknat " + shortDate(contract.signedAt) : "Ej undertecknat · " + shortDate(contract.createdAt)}</p>
            </div>
            {contract.signedAt && (
              <div className="flex flex-wrap gap-2">
                <button type="button" className={secondaryClass} disabled={busy} onClick={() => open(contract.id, false)}>Visa undertecknat</button>
                <button type="button" className={secondaryClass} disabled={busy} onClick={() => open(contract.id, true)}>Ladda ner Word</button>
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
