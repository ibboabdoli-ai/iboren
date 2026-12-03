const stockholmDateFormatter = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Europe/Stockholm",
  year: "numeric",
  month: "2-digit",
  day: "2-digit"
});

export function parseBookingDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith("0000")) return null;

  const date = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) return null;
  return date;
}

export function isPastBookingDate(date: Date, now = new Date()) {
  return date.toISOString().slice(0, 10) < stockholmDateFormatter.format(now);
}

const fixedSwedishHolidays = new Set(["01-01", "01-06", "05-01", "06-06", "12-25", "12-26"]);
const fixedSwedishMajorHolidays = new Set(["01-01", "12-24", "12-25", "12-26", "12-31"]);
const easterHolidayOffsets = new Set([-2, 0, 1, 39, 49]);
const millisecondsPerDay = 86_400_000;

function easterSunday(year: number) {
  // Gregorian computus (Meeus/Jones/Butcher).
  const lunarCycle = year % 19;
  const century = Math.floor(year / 100);
  const yearInCentury = year % 100;
  const leapCenturies = Math.floor(century / 4);
  const solarCorrection = Math.floor((century + 8) / 25);
  const lunarCorrection = Math.floor((century - solarCorrection + 1) / 3);
  const fullMoon = (19 * lunarCycle + century - leapCenturies - lunarCorrection + 15) % 30;
  const weekday = (32 + 2 * (century % 4) + 2 * Math.floor(yearInCentury / 4) - fullMoon - yearInCentury % 4) % 7;
  const correction = Math.floor((lunarCycle + 11 * fullMoon + 22 * weekday) / 451);
  const dayIndex = fullMoon + weekday - 7 * correction + 114;
  const date = new Date(0);
  date.setUTCFullYear(year, Math.floor(dayIndex / 31) - 1, dayIndex % 31 + 1);
  return date;
}

function daysFromEaster(date: Date) {
  return (date.getTime() - easterSunday(date.getUTCFullYear()).getTime()) / millisecondsPerDay;
}

export function isSwedishMajorHoliday(value: string) {
  const date = parseBookingDate(value);
  if (!date) return false;

  // Whole calendar dates for wage offers. Timed OB windows are not represented here.
  const weekday = date.getUTCDay();
  const monthDay = value.slice(5);
  const midsummerEve = weekday === 5 && monthDay >= "06-19" && monthDay <= "06-25";
  const midsummerDay = weekday === 6 && monthDay >= "06-20" && monthDay <= "06-26";
  const easterOffset = daysFromEaster(date);
  return fixedSwedishMajorHolidays.has(monthDay) || midsummerEve || midsummerDay ||
    (easterOffset >= -2 && easterOffset <= 1);
}

export function swedishDayType(value: string) {
  const date = parseBookingDate(value);
  if (!date) return null;

  const dayOfWeek = date.getUTCDay();
  const monthDay = value.slice(5);
  // Named public holidays follow Swedish law (1989:253). For pricing,
  // ordinary Sundays have their own tier.
  const isMidsummerDay = dayOfWeek === 6 && monthDay >= "06-20" && monthDay <= "06-26";
  const isAllSaintsDay = dayOfWeek === 6 && monthDay >= "10-31" && monthDay <= "11-06";
  if (fixedSwedishHolidays.has(monthDay) || easterHolidayOffsets.has(daysFromEaster(date)) || isMidsummerDay || isAllSaintsDay) return "holiday";
  if (dayOfWeek === 0) return "sunday";
  if (dayOfWeek === 6) return "saturday";
  return "weekday";
}

export function bookingDateSurcharge(value: string) {
  const day = swedishDayType(value);
  return day ? { holiday: 50, sunday: 30, saturday: 20, weekday: 0 }[day] : 0;
}
