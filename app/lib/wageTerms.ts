import { isSwedishMajorHoliday, parseBookingDate, swedishDayType } from "./bookingDate";

export const proposedWages = {
  weekday: 170,
  weekend_holiday: 225,
  major_holiday: 285,
  holiday_percent: 12,
};
export type WageTier = Exclude<keyof typeof proposedWages, "holiday_percent">;
export type WageSettings = typeof proposedWages & {
  effective_from: string;
  pay_frequency: "weekly" | "monthly";
  pay_terms: string;
};
export type WageVersion = WageSettings & { id: string };
export type OfferWage = {
  version: string;
  date: string;
  tier: WageTier;
  hourly: number;
  holidayPercent: number;
  frequency: WageSettings["pay_frequency"];
  payTerms: string;
};

function validRate(value: unknown): value is number {
  return typeof value === "number" && value > 0 && value < 100_000_000 &&
    /^\d+(\.\d{1,2})?$/.test(String(value));
}

export function wageTierForDate(date: string): WageTier | null {
  const day = swedishDayType(date);
  if (!day) return null;
  if (isSwedishMajorHoliday(date)) return "major_holiday";
  return day === "weekday" ? "weekday" : "weekend_holiday";
}

export function approvedSettings(value: Record<string, unknown>): WageSettings | null {
  const { approved, weekday, weekend_holiday, major_holiday, holiday_percent, effective_from, pay_frequency, pay_terms } = value;
  if (approved !== true || !validRate(weekday) || !validRate(weekend_holiday) || !validRate(major_holiday)) return null;
  if (!validRate(holiday_percent) || holiday_percent < 12 || holiday_percent > 100) return null;
  if (typeof effective_from !== "string" || !parseBookingDate(effective_from)) return null;
  if (pay_frequency !== "weekly" && pay_frequency !== "monthly") return null;
  if (typeof pay_terms !== "string" || pay_terms.trim().length < 4 || pay_terms.trim().length > 250) return null;
  return { weekday, weekend_holiday, major_holiday, holiday_percent, effective_from, pay_frequency, pay_terms: pay_terms.trim() };
}
