"use client";

import { createClient, type Session, type SupabaseClient } from "@supabase/supabase-js";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import PrivateLink from "./PrivateLink";

export type OnboardingApi = <T>(path?: string, body?: Record<string, unknown>) => Promise<T>;

let auth: SupabaseClient | undefined;

function browserAuth() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (url && key && !auth) auth = createClient(url, key, { auth: { detectSessionInUrl: false } });
  return auth;
}

export const panelClass = "min-w-0 rounded-2xl border border-burgundy/15 bg-porcelain p-4 sm:p-6";
export const controlClass = "min-h-11 w-full rounded-lg border border-burgundy/25 bg-white px-3 py-2 text-base text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-burgundy disabled:opacity-60";
export const actionClass = "inline-flex min-h-11 items-center justify-center rounded-lg bg-burgundy px-4 py-2 text-sm font-bold text-porcelain hover:bg-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-burgundy disabled:opacity-50";
export const secondaryClass = "inline-flex min-h-11 items-center justify-center rounded-lg border border-burgundy/25 px-3 py-2 text-sm font-bold text-burgundy hover:bg-cream focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-burgundy disabled:opacity-50";

export function shortDate(value: string | null) {
  return value ? new Intl.DateTimeFormat("sv-SE", {
    dateStyle: "medium", timeStyle: "short", timeZone: "Europe/Stockholm",
  }).format(new Date(value)) : "–";
}

export function userMessage(error: unknown) {
  return error instanceof Error ? error.message : "Åtgärden kunde inte slutföras.";
}

export default function OnboardingGate({
  admin = false, children,
}: { admin?: boolean; children: (api: OnboardingApi) => ReactNode }) {
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  const [authMessage, setAuthMessage] = useState("");
  const userId = session?.user.id;

  useEffect(() => {
    const client = browserAuth();
    if (!client) {
      setAuthMessage("Personalärenden är inte tillgängliga just nu.");
      setSession(null);
      return;
    }
    const { data } = client.auth.onAuthStateChange((_event, next) => setSession(next));
    return () => data.subscription.unsubscribe();
  }, []);

  const api = useCallback(async <T,>(query = "", body?: Record<string, unknown>): Promise<T> => {
    const current = await browserAuth()?.auth.getSession();
    const token = current?.data.session?.access_token;
    if (!token || current?.data.session?.user.id !== userId) throw new Error("Logga in igen för att fortsätta.");
    const route = admin ? "/api/admin/employee-onboarding" : "/api/employee-onboarding";
    const response = await fetch(route + query, {
      method: body ? "POST" : "GET",
      headers: { Authorization: "Bearer " + token, ...(body && { "Content-Type": "application/json" }) },
      ...(body && { body: JSON.stringify(body) }),
      cache: "no-store",
      redirect: "error",
      referrerPolicy: "no-referrer",
    }).catch(() => { throw new Error("Ingen anslutning. Försök igen."); });
    const result = await response.json().catch(() => null) as { ok?: boolean; data?: T; message?: string } | null;
    if (!response.ok || !result?.ok) throw new Error(result?.message || "Åtgärden kunde inte slutföras.");
    return result.data as T;
  }, [admin, userId]);

  return (
    <main data-onboarding-page className="min-h-screen bg-cream px-4 py-6 text-ink sm:px-6">
      <div className="mx-auto max-w-5xl space-y-4">
        <PrivateLink href={admin ? "/admin" : "/cleaner"} className="inline-block rounded px-1 py-2 text-sm font-bold text-burgundy">
          {admin ? "← Till administrationen" : "← Till städarpanelen"}
        </PrivateLink>
        <h1 className="break-words text-3xl font-bold text-burgundy sm:text-4xl">
          {admin ? "Personalärenden" : "Mina personaluppgifter och avtal"}
        </h1>
        {session === undefined ? <p role="status">Kontrollerar inloggning…</p> :
          session ? <div key={session.user.id}>{children(api)}</div> : (
            <div className={panelClass}>
              <p>{authMessage || "Logga in med ditt personalkonto för att fortsätta."}</p>
              {!authMessage && <PrivateLink href="/login" className={"mt-3 " + actionClass}>Logga in</PrivateLink>}
            </div>
          )}
      </div>
    </main>
  );
}
