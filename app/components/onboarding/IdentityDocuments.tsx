"use client";

import { useEffect, useState, type ChangeEvent } from "react";
import { identityMimeTypes, maxIdentityBytes, type EmployeeDocument, type IdentityMime, type IdentitySide } from "../../lib/onboarding/model";
import { panelClass, secondaryClass, shortDate, userMessage, type OnboardingApi } from "./OnboardingGate";

type SignedPreview = { url: string; expiresIn: number; doc: EmployeeDocument };

function uploadFile(url: string, file: File, update: (value: number) => void) {
  return new Promise<void>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("PUT", url);
    xhr.timeout = 60_000;
    xhr.setRequestHeader("Content-Type", file.type);
    xhr.setRequestHeader("Cache-Control", "max-age=0");
    xhr.setRequestHeader("x-upsert", "false");
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) update(Math.round(100 * event.loaded / event.total));
    };
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) resolve();
      else reject(new Error("Filen kunde inte laddas upp."));
    };
    xhr.onerror = xhr.ontimeout = () => reject(new Error("Uppladdningen avbröts. Försök igen."));
    xhr.send(file);
  });
}

export default function IdentityDocuments({
  docs, api, employeeId, uploadEnabled, refresh,
}: { docs: EmployeeDocument[]; api: OnboardingApi; employeeId?: string; uploadEnabled: boolean; refresh: () => Promise<void> }) {
  const [preview, setPreview] = useState<SignedPreview | null>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [deleteId, setDeleteId] = useState<string | null>(null);

  useEffect(() => {
    if (!preview) return;
    const timer = setTimeout(() => setPreview(null), preview.expiresIn * 1000);
    return () => clearTimeout(timer);
  }, [preview]);

  function act<T>(action: string, data: Record<string, unknown>) {
    return api<T>("", { action, employeeId, ...data });
  }

  async function choose(side: IdentitySide, event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setPreview(null);
    setMessage("");
    if (!identityMimeTypes.includes(file.type as IdentityMime) || !file.size || file.size > maxIdentityBytes) {
      setMessage("Välj en JPG-, PNG- eller PDF-fil på högst 5 MB.");
      return;
    }
    setBusy(true);
    setProgress(0);
    try {
      const upload = await act<{ uploadUrl: string; id: string }>("beginDocument", { side, sizeBytes: file.size, mimeType: file.type });
      await uploadFile(upload.uploadUrl, file, setProgress);
      const result = await act<{ pendingRemoval: boolean }>("completeDocument", { documentId: upload.id });
      await refresh();
      setMessage(result.pendingRemoval ? "Dokumentet är sparat. Den tidigare filen köas för radering." : "Dokument sparat.");
    } catch (error) {
      setMessage(userMessage(error));
    } finally {
      setProgress(null);
      setBusy(false);
    }
  }

  async function view(doc: EmployeeDocument) {
    setMessage("");
    setPreview(null);
    setBusy(true);
    try {
      const signed = await act<Omit<SignedPreview, "doc">>("previewDocument", { documentId: doc.id });
      setPreview({ ...signed, doc });
    } catch (error) {
      setMessage(userMessage(error));
    } finally {
      setBusy(false);
    }
  }

  async function remove(id: string) {
    setPreview(null);
    setBusy(true);
    setMessage("");
    try {
      const { pendingRemoval } = await act<{ pendingRemoval: boolean }>("deleteDocument", { documentId: id });
      setDeleteId(null);
      await refresh();
      setMessage(pendingRemoval ? "Förhandsvisningen är stängd. Filen köas för radering." : "Dokument raderat.");
    } catch (error) {
      setMessage(userMessage(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className={panelClass} aria-labelledby="identity-document-heading">
      <h2 id="identity-document-heading" className="text-xl font-bold text-burgundy">ID-handlingar</h2>
      <p className="mt-2 text-sm text-ink/80">
        {employeeId ? "Uppladdade handlingar är tillgängliga i upp till sju dagar." : "Vid identitetskontroll på distans kan du frivilligt ladda upp en bild av ditt ID-kort. Du kan fortsätta med avtalet utan att ladda upp en fil. JPG, PNG eller PDF, högst 5 MB. Filen tas bort efter kontrollen. En ogranskad fil blir otillgänglig efter sju dagar och raderas vid gallring."}
      </p>
      {!uploadEnabled && !employeeId && <p className="mt-2 text-sm text-ink/75">ID-uppladdning är inte tillgänglig just nu. Du kan fortsätta utan dokument.</p>}
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        {(["front", "back"] as const).map((side) => {
          const doc = docs.find((item) => item.side === side);
          const title = side === "front" ? "Framsida" : "Baksida (vid behov)";
          return (
            <div key={side} className="min-w-0 rounded-xl bg-cream p-3">
              <h3 className="font-bold">{title}</h3>
              {doc ? (
                <>
                  <p className="my-2 text-xs text-ink/75">Tillgänglig till {shortDate(doc.expiresAt)}</p>
                  <div className="flex flex-wrap gap-2">
                    <button type="button" className={secondaryClass} onClick={() => view(doc)} disabled={busy}>Förhandsvisa</button>
                    <button type="button" className={secondaryClass} onClick={() => setDeleteId(doc.id)} disabled={busy}>Radera</button>
                  </div>
                  {deleteId === doc.id && (
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <button type="button" className={secondaryClass} onClick={() => remove(doc.id)} disabled={busy}>Radera filen</button>
                      <button type="button" className={secondaryClass} onClick={() => setDeleteId(null)} disabled={busy}>Avbryt</button>
                    </div>
                  )}
                </>
              ) : <p className="my-2 text-sm text-ink/75">Ingen handling uppladdad</p>}
              {uploadEnabled && (
                <label className="mt-3 block text-sm font-semibold">
                  {doc ? "Byt fil" : "Välj fil"}
                  <input className="mt-1 block w-full min-w-0 text-sm" type="file" aria-label={title}
                    accept=".jpg,.jpeg,.png,.pdf,image/jpeg,image/png,application/pdf" disabled={busy}
                    onChange={(event) => choose(side, event)} />
                </label>
              )}
            </div>
          );
        })}
      </div>
      {progress !== null && (
        <div className="mt-3">
          <label className="text-sm" htmlFor="id-upload-progress">{progress === 100 ? "Kontrollerar filen…" : "Laddar upp " + progress + " %"}</label>
          <progress className="block w-full" id="id-upload-progress" value={progress} max={100} />
        </div>
      )}
      {preview && docs.some((doc) => doc.id === preview.doc.id) && (
        <aside className="mt-4 rounded-xl border border-burgundy/15 p-3">
          <button type="button" className={secondaryClass} onClick={() => setPreview(null)}>Stäng förhandsvisning</button>
          {preview.doc.mimeType === "application/pdf" ? (
            <a className={"ml-2 " + secondaryClass} href={preview.url} target="_blank" rel="noopener noreferrer">Öppna PDF i ny flik</a>
          ) : (
            // The private URL must go directly to Storage rather than through the shared image cache.
            // eslint-disable-next-line @next/next/no-img-element
            <img className="mt-3 max-h-80 max-w-full rounded-lg object-contain" src={preview.url} alt="Förhandsvisning av ID-handling" referrerPolicy="no-referrer" />
          )}
        </aside>
      )}
      {message && <p className="mt-3 text-sm font-semibold" role="status">{message}</p>}
    </section>
  );
}
