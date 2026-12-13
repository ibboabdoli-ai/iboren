"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import ContractHistory from "../../components/onboarding/ContractHistory";
import WageSettings from "./WageSettings";
import IdentityDocuments from "../../components/onboarding/IdentityDocuments";
import OnboardingGate, { actionClass, controlClass, panelClass, secondaryClass, shortDate, userMessage, type OnboardingApi } from "../../components/onboarding/OnboardingGate";
import { contractFields, employeeStatuses, type ContractTerms, type EmployeeOnboarding, type EmployeeProfile, type EmployeeStatus, type EmployerDefaults, type IdentityMethod } from "../../lib/onboarding/model";

const stateLabel: Record<EmployeeStatus, string> = { onboarding: "Under introduktion", active: "Aktiv", inactive: "Inaktiv" };
type Employee = { id: string; name: string; status: EmployeeStatus | null; verified: boolean };

const initialTerms = Object.fromEntries(contractFields.map(([key]) => [key, ""])) as ContractTerms;

function ContractEditor({ busy, defaults, employee, onSave }: {
  busy: boolean; defaults?: EmployerDefaults; employee: EmployeeProfile; onSave: (terms: ContractTerms & { startTime: string }) => Promise<void>;
}) {
  const [terms, setTerms] = useState<ContractTerms>(() => ({ ...initialTerms, ...defaults }));
  const [reviewed, setReviewed] = useState(false);
  const [startTime, setStartTime] = useState("");
  function changeTerm(field: keyof ContractTerms, value: string) {
    setTerms(previous => ({ ...previous, [field]: value }));
    setReviewed(false);
  }
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (reviewed) void onSave({ ...terms, startTime });
  }
  return (
    <details className="mt-4 rounded-xl border border-burgundy/15 p-3">
      <summary className="min-h-11 cursor-pointer py-2 font-bold text-burgundy">Skapa ny avtalsversion</summary>
      <p className="my-2 text-sm"><b>Arbetstagare:</b> {employee.legalName}, {employee.address}, {employee.postalCode} {employee.city}</p>
      {defaults && <p className="mb-2 text-sm">Arbetsgivaruppgifter och arbetsområde är förifyllda. Ange de datum och lönevillkor som gäller för medarbetaren.</p>}
      <p className="mb-3 text-sm text-ink/80">Kontrollera anställningsvillkoren. Arbetstagaren kan underteckna förslaget först. Underteckna sedan för Iboren innan arbetet börjar.</p>
      <form autoComplete="off" onSubmit={submit} className="grid gap-3 sm:grid-cols-2">
        {contractFields.map(([field, label]) => {
          const long = field === "employmentConditions" || field === "workingTime" || field === "paySchedule" || field === "workplaces";
          return (
            <label key={field} className={(long ? "sm:col-span-2 " : "") + "block min-w-0 text-sm font-bold"}>
              {label}
              {long ? <textarea required rows={3} maxLength={field === "workplaces" ? 500 : field === "paySchedule" ? 750 : field === "workingTime" ? 2000 : 3000}
                className={"mt-1 " + controlClass} value={terms[field]} onChange={(event) => changeTerm(field, event.target.value)} />
                : <input required type={field.endsWith("Date") ? "date" : "text"}
                  inputMode={field === "hourlyGross" || field === "holidayPercent" ? "decimal" : field === "employerNumber" ? "numeric" : "text"}
                  min={field === "endDate" ? terms.startDate : undefined}
                  className={"mt-1 " + controlClass} value={terms[field]} onChange={(event) => changeTerm(field, event.target.value)} />}
            </label>
          );
        })}
        <label className="block text-sm font-bold">
          Planerad starttid första dagen (svensk tid)
          <input required type="time" className={"mt-1 " + controlClass} value={startTime}
            onChange={(event) => { setStartTime(event.target.value); setReviewed(false); }} />
        </label>
        <label className="flex min-h-11 items-center gap-3 text-sm font-semibold sm:col-span-2">
          <input type="checkbox" required checked={reviewed} onChange={(event) => setReviewed(event.target.checked)} />
          Jag har kontrollerat att villkoren stämmer för den här anställningen.
        </label>
        <button type="submit" className={"w-fit " + actionClass} disabled={busy}>Spara avtalsförslag</button>
      </form>
    </details>
  );
}

function EmployeeDetail({ employeeId, api, updateList }: { employeeId: string; api: OnboardingApi; updateList: () => Promise<void> }) {
  const [data, setData] = useState<EmployeeOnboarding | null>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [method, setMethod] = useState<IdentityMethod>("in_person");
  const [confirmIdentity, setConfirmIdentity] = useState(false);

  const refresh = useCallback(async () => {
    setData(await api<EmployeeOnboarding>("?employeeId=" + encodeURIComponent(employeeId)));
  }, [api, employeeId]);

  useEffect(() => {
    void refresh().catch((error) => setMessage(userMessage(error)));
  }, [refresh]);

  async function update(action: string, fields: Record<string, unknown>, success: string) {
    setBusy(true);
    setMessage("");
    try {
      const result = await api<{ pendingRemoval?: boolean }>("", { action, employeeId, ...fields });
      setConfirmIdentity(false);
      await refresh();
      await updateList();
      setMessage(result.pendingRemoval ? success + " Filerna köas för radering." : success);
    } catch (error) {
      setMessage(userMessage(error));
    } finally {
      setBusy(false);
    }
  }

  if (!data) return <p role="status" className={panelClass}>{message || "Laddar personalprofil…"}</p>;
  const remoteReview = (
    <>
      {data.status !== "inactive" && !data.verifiedAt && <section className={panelClass}>
        <h2 className="text-xl font-bold text-burgundy">Identitetskontroll på distans</h2>
        <p className="my-2 text-sm">För personal som du inte träffar på plats. Medarbetaren kan ladda upp sitt ID-kort frivilligt redan innan personaluppgifterna sparas.</p>
        <button type="button" className={secondaryClass} disabled={busy} onClick={() => update("setRemoteId", { requested: !data.remoteIdRequested }, "Inställningen har sparats.")}>
          {data.remoteIdRequested ? "Stäng uppladdningen" : "Tillåt frivillig ID-uppladdning"}
        </button>
      </section>}
      {(data.profile || data.documents.length > 0) && <IdentityDocuments docs={data.documents} api={api} employeeId={employeeId} uploadEnabled={false} refresh={refresh} />}
    </>
  );
  if (!data.profile) return (
    <div className="space-y-4">
      <p className={panelClass}>Personalen har ännu inte skickat in sina uppgifter.</p>
      {remoteReview}
      <WageSettings key={employeeId} employeeId={employeeId} api={api} />
      {message && <p className={panelClass} role="status">{message}</p>}
    </div>
  );
  const person = data.profile;
  const details = [
    ["Juridiskt namn", person.legalName], ["Personnummer", person.personalNumber],
    ["Adress", person.address + ", " + person.postalCode + " " + person.city],
    ["Telefon", person.phone], ["E-post", person.email],
    ["Lönekonto", person.clearingNumber + " · " + person.accountNumber],
  ];
  return (
    <div className="space-y-4">
      <section className={panelClass} aria-labelledby="admin-profile-title">
        <h2 id="admin-profile-title" className="text-xl font-bold text-burgundy">{person.legalName}</h2>
        <dl className="mt-3 grid gap-3 sm:grid-cols-2">
          {details.map(([label, value]) => (
            <div key={label} className="min-w-0 break-words"><dt className="text-xs font-bold text-ink/75">{label}</dt><dd className="text-sm">{value}</dd></div>
          ))}
        </dl>
        <label className="mt-4 block max-w-xs text-sm font-bold">
          Personalstatus
          <select className={"mt-1 " + controlClass} disabled={busy} value={data.status || "onboarding"}
            onChange={(event) => update("setStatus", { status: event.target.value }, "Personalstatus sparad.")}>
            {employeeStatuses.map((status) => <option key={status} value={status}>{stateLabel[status]}</option>)}
          </select>
        </label>
        <p className="mt-2 text-xs text-ink/70">Statusen gäller personalärendet.</p>
      </section>

      {remoteReview}
      <WageSettings key={employeeId} employeeId={employeeId} api={api} />
      <section className={panelClass} aria-labelledby="admin-verification-heading">
        <h2 id="admin-verification-heading" className="text-xl font-bold text-burgundy">Identitetskontroll</h2>
        {data.verifiedAt ? <p className="mt-2 text-sm text-green-800">Kontrollerad {data.identityMethod === "in_person" ? "på plats" : "mot uppladdat dokument"} · {shortDate(data.verifiedAt)}</p> : (
          <form className="mt-3 space-y-2" onSubmit={(event) => {
            event.preventDefault();
            void update("verifyIdentity", { method, confirmed: confirmIdentity, updatedAt: data.updatedAt, documentIds: data.documents.map((doc) => doc.id) }, "Identitetskontrollen har registrerats.");
          }}>
            <label className="block max-w-xs text-sm font-bold">
              Kontrollmetod
              <select className={"mt-1 " + controlClass} value={method} onChange={(event) => setMethod(event.target.value as IdentityMethod)}>
                <option value="in_person">ID visat på plats</option>
                <option value="document" disabled={!data.documents.length}>Uppladdad ID-handling granskad</option>
              </select>
            </label>
            <label className="flex min-h-11 items-center gap-3 text-sm font-semibold">
              <input type="checkbox" required checked={confirmIdentity} onChange={(event) => setConfirmIdentity(event.target.checked)} />
              Jag har kontrollerat identiteten. Uppladdade filer raderas efter kontrollen.
            </label>
            <button type="submit" className={actionClass} disabled={busy}>Registrera kontroll och radera filer</button>
          </form>
        )}
      </section>

      <section className={panelClass} aria-labelledby="admin-contract-heading">
        <h2 id="admin-contract-heading" className="text-xl font-bold text-burgundy">Anställningsavtal</h2>
        {data.latestContract && (
          <details className="mt-3">
            <summary className={"cursor-pointer " + secondaryClass}>Läs aktuell version {data.latestContract.version}</summary>
            <pre className="mt-2 whitespace-pre-wrap break-words rounded-xl bg-cream p-4 font-sans text-sm leading-relaxed">{data.latestContract.text}</pre>
          </details>
        )}
        <ContractHistory api={api} employeeId={employeeId} versions={data.contracts} onDecision={update} deciding={busy} />
        {data.status !== "inactive" && <ContractEditor key={data.latestContract?.id ?? "first"} busy={busy} defaults={data.employerDefaults} employee={person} onSave={(terms) => update("issueContract", { terms, reviewed: true }, "Avtalsversionen har sparats.")} />}
      </section>
      {message && <div className="sticky bottom-2 flex items-center justify-between gap-2 rounded-xl border border-burgundy/20 bg-porcelain p-3 shadow-soft" role="status">
        <p className="text-sm font-semibold">{message}</p><button type="button" className={secondaryClass} onClick={() => setMessage("")}>Stäng</button>
      </div>}
    </div>
  );
}

function AdminWorkspace({ api }: { api: OnboardingApi }) {
  const [employees, setEmployees] = useState<Employee[] | null>(null);
  const [selected, setSelected] = useState("");
  const [message, setMessage] = useState("");
  const refresh = useCallback(async () => setEmployees(await api<Employee[]>()), [api]);

  useEffect(() => {
    void refresh().catch((error) => setMessage(userMessage(error)));
  }, [refresh]);

  if (!employees) return <p role={message ? "alert" : "status"} className={panelClass}>{message || "Laddar personal…"}</p>;
  return (
    <div className="grid items-start gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
      <section className={panelClass} aria-labelledby="employee-list">
        <h2 className="text-xl font-bold text-burgundy" id="employee-list">Städpersonal</h2>
        {!employees.length && <p className="mt-2 text-sm">Inga personalposter hittades.</p>}
        <ul className="mt-3 space-y-2">
          {employees.map((employee) => (
            <li key={employee.id}>
              <button type="button" aria-pressed={selected === employee.id} onClick={() => setSelected(employee.id)}
                className="min-h-11 w-full break-words rounded-lg bg-cream p-3 text-left aria-pressed:ring-2 aria-pressed:ring-burgundy">
                <span className="block text-sm font-bold">{employee.name}</span>
                <span className="block text-xs text-ink/80">{employee.status ? stateLabel[employee.status] : "Inväntar uppgifter"}{employee.verified ? " · Identitet kontrollerad" : ""}</span>
              </button>
            </li>
          ))}
        </ul>
      </section>
      {selected && <EmployeeDetail key={selected} employeeId={selected} api={api} updateList={refresh} />}
    </div>
  );
}

export default function EmployeeAdminPanel() {
  return <OnboardingGate admin>{(api) => <AdminWorkspace api={api} />}</OnboardingGate>;
}
