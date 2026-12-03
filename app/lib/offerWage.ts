import type { SupabaseClient } from "@supabase/supabase-js";
import { wageTierForDate, type OfferWage, type WageTier, type WageVersion } from "./wageTerms";

export async function offerWage(db: SupabaseClient, assignment: { id: string; employee_id: string; status: string }, date: string | null): Promise<OfferWage | null> {
  if (assignment.status === "assigned") {
    const tier = date && wageTierForDate(date);
    if (!tier || !date) return null;
    const { data, error } = await db.from("employee_wage_versions").select("*").eq("employee_id", assignment.employee_id)
      .lte("effective_from", date).order("effective_from", { ascending: false }).order("approved_at", { ascending: false }).order("id", { ascending: false }).limit(1).maybeSingle<WageVersion>();
    if (error) throw error;
    return data && { version: data.id, date, tier, hourly: data[tier], holidayPercent: data.holiday_percent, frequency: data.pay_frequency, payTerms: data.pay_terms };
  }
  const { data, error } = await db.from("assignment_wage_acceptances").select("wage_id,work_date,tier,hourly,employee_wage_versions(holiday_percent,pay_frequency,pay_terms)")
    .eq("employee_id", assignment.employee_id).eq("assignment_id", assignment.id).order("accepted_at", { ascending: false }).limit(1)
    .maybeSingle<{ wage_id: string; work_date: string; tier: WageTier; hourly: number; employee_wage_versions: Pick<WageVersion, "holiday_percent" | "pay_frequency" | "pay_terms"> }>();
  if (error) throw error;
  return data && {
    version: data.wage_id,
    date: data.work_date,
    tier: data.tier,
    hourly: data.hourly,
    holidayPercent: data.employee_wage_versions.holiday_percent,
    frequency: data.employee_wage_versions.pay_frequency,
    payTerms: data.employee_wage_versions.pay_terms,
  };
}
