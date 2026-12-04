"use client";

import { useState } from "react";
import type { ContractSummary, SignedContract } from "../../lib/onboarding/model";
import { secondaryClass, shortDate, userMessage, type OnboardingApi } from "./OnboardingGate";
import { SignatureStrokes, signatureViewBox } from "./SignaturePad";

export default function ContractHistory({ versions, api, employeeId }: { versions: ContractSummary[]; api: OnboardingApi; employeeId?: string }) {
  const [opened, setOpened] = useState<SignedContract | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function open(id: string, download: boolean) {
    setBusy(true);
    setMessage("");
    try {
      const contract = await api<SignedContract>("", {
        action: "downloadContract", employeeId, contractId: id,
      });
      if (!download) {
        setOpened(contract);
        return;
      }
      const url = URL.createObjectURL(new Blob([contract.text], { type: "text/plain;charset=utf-8" }));
      const link = document.createElement("a");
      link.href = url;
      link.download = "anstallningsavtal-v" + contract.version + ".txt";
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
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
                <button type="button" className={secondaryClass} disabled={busy} onClick={() => open(contract.id, true)}>Ladda ner textfil</button>
              </div>
            )}
          </li>
        ))}
      </ul>
      {opened && (
        <div className="mt-3">
          <button type="button" className={secondaryClass} onClick={() => setOpened(null)}>Stäng avtal</button>
          <pre className="mt-2 whitespace-pre-wrap break-words rounded-xl bg-cream p-4 font-sans text-sm leading-relaxed">{opened.text}</pre>
          {opened.drawing && (
            <figure className="mt-3 max-w-md space-y-2">
              <figcaption className="text-sm font-bold">Ritad underskrift för version {opened.version}</figcaption>
              <svg role="img" aria-label="Sparad ritad underskrift" viewBox={signatureViewBox}
                className="block w-full rounded-lg border border-burgundy/25 bg-white text-ink">
                <SignatureStrokes drawing={opened.drawing} />
              </svg>
            </figure>
          )}
        </div>
      )}
      {message && <p role="alert" className="mt-2 text-sm text-burgundy">{message}</p>}
    </div>
  );
}
