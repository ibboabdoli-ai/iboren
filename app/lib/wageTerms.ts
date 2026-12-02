import { parseBookingDate } from "./bookingDate";

export const proposedWages = {weekday:170,saturday:185,sunday:195,holiday:220,holiday_percent:12};
export type WageTier = "weekday" | "saturday" | "sunday" | "holiday";
export type WageSettings = typeof proposedWages & {effective_from:string;pay_frequency:"weekly"|"monthly";pay_terms:string};
export type WageVersion = WageSettings & {id:string};
export type OfferWage = {version:string;date:string;tier:WageTier;hourly:number;holidayPercent:number;frequency:string;payTerms:string};

export function approvedSettings(value: Record<string, unknown>): WageSettings | null {
  const validRate = (n: unknown) => typeof n === "number" && Number.isFinite(n) && n > 0 && n < 100000000 && /^\d+(\.\d{1,2})?$/.test(String(n));
  if (value.approved !== true || !Object.keys(proposedWages).every(key => validRate(value[key])) ||
      Number(value.holiday_percent) < 12 || Number(value.holiday_percent) > 100 ||
      typeof value.effective_from !== "string" || !parseBookingDate(value.effective_from) ||
      !["weekly","monthly"].includes(String(value.pay_frequency)) || typeof value.pay_terms !== "string" ||
      value.pay_terms.trim().length < 4 || value.pay_terms.trim().length > 250) return null;
  return {weekday:Number(value.weekday),saturday:Number(value.saturday),sunday:Number(value.sunday),holiday:Number(value.holiday),
    holiday_percent:Number(value.holiday_percent),effective_from:value.effective_from,pay_frequency:value.pay_frequency as WageSettings["pay_frequency"],pay_terms:value.pay_terms.trim()};
}
