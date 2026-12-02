export type Plan = { count: number; stepDays?: number; stepMonths?: number; label: string };

export function getRecurringPlan(frequency: string | null): Plan | null {
  const value = (frequency || "").trim().toLowerCase();
  if (["varje vecka", "every week", "weekly"].includes(value)) return { count: 8, stepDays: 7, label: "weekly" };
  if (["varannan vecka", "every other week", "biweekly", "bi-weekly"].includes(value)) return { count: 6, stepDays: 14, label: "every_other_week" };
  if (["var fjärde vecka", "every four weeks", "every fourth week"].includes(value)) return { count: 6, stepDays: 28, label: "every_four_weeks" };
  if (["varje månad", "every month", "monthly"].includes(value)) return { count: 6, stepMonths: 1, label: "monthly" };
  return null;
}
