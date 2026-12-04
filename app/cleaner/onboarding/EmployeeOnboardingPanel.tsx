"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import ContractHistory from "../../components/onboarding/ContractHistory";
import IdentityDocuments from "../../components/onboarding/IdentityDocuments";
import OnboardingGate, { actionClass, controlClass, panelClass, secondaryClass, shortDate, userMessage, type OnboardingApi } from "../../components/onboarding/OnboardingGate";
import SignaturePad from "../../components/onboarding/SignaturePad";
import { emptyProfile, type EmployeeOnboarding, type EmployeeProfile } from "../../lib/onboarding/model";
import type { SignatureDrawing } from "../../lib/onboarding/signatureDrawing";

const inputs = [
  { field: "legalName", label: "Fullständigt juridiskt namn", mode: "text", max: 150 },
  { field: "personalNumber", label: "Personnummer", mode: "numeric", max: 15, hint: "ÅÅÅÅMMDD-XXXX" },
  { field: "address", label: "Gatuadress", mode: "text", max: 200 },
  { field: "postalCode", label: "Postnummer", mode: "numeric", max: 8 },
  { field: "city", label: "Ort", mode: "text", max: 100 },
  { field: "phone", label: "Telefonnummer", mode: "tel", max: 35 },
  { field: "email", label: "E-postadress", mode: "email", max: 254 },
  { field: "clearingNumber", label: "Clearingnummer", mode: "numeric", max: 8 },
  { field: "accountNumber", label: "Kontonummer för lön", mode: "numeric", max: 24 },
] as const;

function ContractSigningForm({ busy, sign }: {
  busy: boolean;
  sign: (name: string, accepted: boolean, drawing: SignatureDrawing) => Promise<void>;
}) {
  const [signerName, setSignerName] = useState("");
  const [accepted, setAccepted] = useState(false);
  const [drawing, setDrawing] = useState<SignatureDrawing>([]);

  return (
    <form className="mt-4" autoComplete="off" onSubmit={(event) => {
      event.preventDefault();
      if (!busy) void sign(signerName, accepted, drawing);
    }}>
      <fieldset disabled={busy} className="min-w-0 space-y-3">
        <p className="text-sm text-ink/80">Det här är en elektronisk underskrift med ditt namn och konto.</p>
        <label className="flex min-h-11 items-center gap-3 text-sm font-semibold">
          <input type="checkbox" required checked={accepted} onChange={(event) => setAccepted(event.target.checked)} />
          Jag har läst och accepterar villkoren i den här avtalsversionen.
        </label>
        <label className="block max-w-sm text-sm font-bold">
          Juridiskt namn för underskrift
          <input required maxLength={150} autoComplete="off" className={"mt-1 " + controlClass}
            value={signerName} onChange={(event) => setSignerName(event.target.value)} />
        </label>
        <SignaturePad drawing={drawing} setDrawing={setDrawing} disabled={busy} />
        <button className={actionClass} type="submit">Underteckna avtalet</button>
      </fieldset>
    </form>
  );
}

function EmployeeWorkspace({ api }: { api: OnboardingApi }) {
  const [data, setData] = useState<EmployeeOnboarding | null>(null);
  const [draft, setDraft] = useState<EmployeeProfile>(emptyProfile);
  const [initialMessage, setInitialMessage] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(async () => {
    const next = await api<EmployeeOnboarding>();
    setData(next);
    return next;
  }, [api]);

  useEffect(() => {
    let current = true;
    api<EmployeeOnboarding>().then((next) => {
      if (current) {
        setData(next);
        setDraft(next.profile || emptyProfile);
      }
    }).catch((error) => {
      if (current) setInitialMessage(userMessage(error));
    });
    return () => { current = false; };
  }, [api]);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      await api("", { action: "saveProfile", profile: draft });
      const next = await refresh();
      setDraft(next.profile || emptyProfile);
      setMessage("Personaluppgifterna har sparats.");
    } catch (error) {
      setMessage(userMessage(error));
    } finally {
      setBusy(false);
    }
  }

  async function sign(signerName: string, accepted: boolean, drawing: SignatureDrawing) {
    const contract = data?.latestContract;
    if (!contract?.canSign) return;
    setBusy(true);
    setMessage("");
    try {
      await api("", {
        action: "signContract", contractId: contract.id, digest: contract.digest, signerName, accepted,
        ...(drawing.length ? { drawing } : {}),
      });
      await refresh();
      setMessage("Avtalet har undertecknats.");
    } catch (error) {
      setMessage(userMessage(error));
      try { await refresh(); } catch { /* Keep the original signing message. */ }
    } finally {
      setBusy(false);
    }
  }

  if (!data) return <p role={initialMessage ? "alert" : "status"} className={panelClass}>{initialMessage || "Laddar din personalprofil…"}</p>;
  return (
    <div className="space-y-4">
      {(data.remoteIdRequested || data.documents.length > 0) && <IdentityDocuments docs={data.documents} api={api} uploadEnabled={data.uploadEnabled} refresh={async () => { await refresh(); }} />}
      <section className={panelClass} aria-labelledby="profile-title">
        <h2 id="profile-title" className="text-xl font-bold text-burgundy">Personaluppgifter</h2>
        <p className="mt-2 text-sm text-ink/80">Uppgifterna används för personaladministration och löneutbetalning. De visas för dig och behöriga administratörer.</p>
        {data.verifiedAt && <p className="mt-2 text-sm font-semibold text-green-800">Identitet kontrollerad {shortDate(data.verifiedAt)}</p>}
        {data.status === "inactive" && <p className="mt-2 text-sm font-semibold">Personalförhållandet är markerat som inaktivt. Du kan läsa sparade uppgifter och avtal.</p>}
        <form autoComplete="off" onSubmit={save} className="mt-4">
          <fieldset disabled={busy || data.status === "inactive"} className="grid min-w-0 gap-3 sm:grid-cols-2">
            {inputs.map(({ field, label, mode, max, ...rest }) => (
              <label key={field} className="block min-w-0 text-sm font-bold">
                {label}
                <input
                  className={"mt-1 " + controlClass}
                  type={mode === "tel" || mode === "email" ? mode : "text"}
                  inputMode={mode}
                  autoComplete="off"
                  spellCheck={false}
                  required
                  maxLength={max}
                  placeholder={"hint" in rest ? rest.hint : undefined}
                  value={draft[field]}
                  onChange={(event) => setDraft({ ...draft, [field]: event.target.value })}
                />
              </label>
            ))}
            <button className={"w-fit " + actionClass} type="submit">Spara uppgifter</button>
          </fieldset>
        </form>
      </section>


      <section className={panelClass} aria-labelledby="contract-title">
        <h2 className="text-xl font-bold text-burgundy" id="contract-title">Anställningsavtal</h2>
        {data.latestContract ? (
          <>
            <h3 className="mt-3 font-bold">Version {data.latestContract.version}</h3>
            <pre className="mt-2 whitespace-pre-wrap break-words rounded-xl bg-cream p-4 font-sans text-sm leading-relaxed">{data.latestContract.text}</pre>
            {data.latestContract.canSign ? (
              <ContractSigningForm key={data.latestContract.id} busy={busy} sign={sign} />
            ) : <p className="mt-3 text-sm text-ink/80">{data.latestContract.signedAt ? "Undertecknat " + shortDate(data.latestContract.signedAt) : "Den här versionen är inte öppen för underskrift."}</p>}
          </>
        ) : <p className="mt-2 text-sm text-ink/80">Inget avtal har lagts upp ännu.</p>}
        <ContractHistory versions={data.contracts} api={api} />
      </section>
      {message && <div className="sticky bottom-2 flex items-center justify-between gap-2 rounded-xl border border-burgundy/20 bg-porcelain p-3 shadow-soft" role="status">
        <p className="text-sm font-semibold">{message}</p><button type="button" className={secondaryClass} onClick={() => setMessage("")}>Stäng</button>
      </div>}
    </div>
  );
}

export default function EmployeeOnboardingPanel() {
  return <OnboardingGate>{(api) => <EmployeeWorkspace api={api} />}</OnboardingGate>;
}
