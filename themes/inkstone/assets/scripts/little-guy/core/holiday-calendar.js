const DAY_MS = 86400000;
const CHINESE_CALENDAR = "en-u-ca-chinese";

export const DEFAULT_CALENDAR_TIME_ZONE = "Asia/Shanghai";

export const CALENDAR_HOLIDAY_IDS = Object.freeze([
  "new-year",
  "spring-festival",
  "lantern-festival",
  "valentines-day",
  "qingming",
  "labor-day",
  "childrens-day",
  "dragon-boat",
  "qixi",
  "mid-autumn",
  "national-day",
  "double-ninth",
  "halloween",
  "winter-solstice",
  "christmas",
]);

// Movable traditional festivals come before fixed-date observances so a
// calendar collision keeps the rarer date. Config can reorder this list.
export const DEFAULT_CALENDAR_PRIORITY = Object.freeze([
  "winter-solstice",
  "spring-festival",
  "lantern-festival",
  "mid-autumn",
  "dragon-boat",
  "qixi",
  "double-ninth",
  "qingming",
  "new-year",
  "valentines-day",
  "national-day",
  "labor-day",
  "childrens-day",
  "halloween",
  "christmas",
]);

const HOLIDAY_RULES = Object.freeze({
  "new-year": Object.freeze({
    skin: "new-year",
    label: "元旦",
    matches: ({ parts }) => gregorianWindow(parts, 1, 1, 3),
  }),
  "spring-festival": Object.freeze({
    skin: "spring-festival",
    label: "春节",
    matches: ({ lunar }) => {
      const today = lunar(0);
      const tomorrow = lunar(1);
      return regularLunar(today, 1, 1, 7) || regularLunar(tomorrow, 1, 1, 1);
    },
  }),
  "lantern-festival": Object.freeze({
    skin: "lantern-festival",
    label: "元宵",
    matches: ({ lunar }) => regularLunar(lunar(0), 1, 14, 16),
  }),
  "valentines-day": Object.freeze({
    skin: "valentines-day",
    label: "情人节",
    matches: ({ parts }) => parts.month === 2 && parts.day === 14,
  }),
  qingming: Object.freeze({
    skin: "qingming",
    label: "清明",
    matches: ({ dayNumber, solarTermDay }) => Math.abs(dayNumber - solarTermDay("qingming")) <= 1,
  }),
  "labor-day": Object.freeze({
    skin: "labor-day",
    label: "劳动节",
    matches: ({ parts }) => gregorianWindow(parts, 5, 1, 3),
  }),
  "childrens-day": Object.freeze({
    skin: "childrens-day",
    label: "儿童节",
    matches: ({ parts }) => parts.month === 6 && parts.day === 1,
  }),
  "dragon-boat": Object.freeze({
    skin: "dragon-boat",
    label: "端午",
    matches: ({ lunar }) => regularLunar(lunar(0), 5, 4, 6),
  }),
  qixi: Object.freeze({
    skin: "qixi",
    label: "七夕",
    matches: ({ lunar }) => regularLunar(lunar(0), 7, 7, 7),
  }),
  "mid-autumn": Object.freeze({
    skin: "mid-autumn",
    label: "中秋",
    matches: ({ lunar }) => regularLunar(lunar(0), 8, 14, 16),
  }),
  "national-day": Object.freeze({
    skin: "national-day",
    label: "国庆",
    matches: ({ parts }) => gregorianWindow(parts, 10, 1, 3),
  }),
  "double-ninth": Object.freeze({
    skin: "double-ninth",
    label: "重阳",
    matches: ({ lunar }) => regularLunar(lunar(0), 9, 9, 9),
  }),
  halloween: Object.freeze({
    skin: "halloween",
    label: "万圣夜",
    matches: ({ parts }) => parts.month === 10 && parts.day >= 30 && parts.day <= 31,
  }),
  "winter-solstice": Object.freeze({
    skin: "winter-solstice",
    label: "冬至",
    matches: ({ dayNumber, solarTermDay }) => dayNumber === solarTermDay("winter-solstice"),
  }),
  christmas: Object.freeze({
    skin: "christmas",
    label: "圣诞节",
    matches: ({ parts }) => parts.month === 12 && parts.day >= 20 && parts.day <= 26,
  }),
});

const zoneFormatters = new Map();
const chineseFormatters = new Map();
const solarTermCache = new Map();

function formatterFor(timeZone) {
  let formatter = zoneFormatters.get(timeZone);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat("en-US", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hourCycle: "h23",
    });
    zoneFormatters.set(timeZone, formatter);
  }
  return formatter;
}

function chineseFormatterFor(timeZone) {
  let formatter = chineseFormatters.get(timeZone);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat(CHINESE_CALENDAR, {
      timeZone,
      year: "numeric",
      month: "numeric",
      day: "numeric",
    });
    chineseFormatters.set(timeZone, formatter);
  }
  return formatter;
}

function partsToObject(parts) {
  const result = {};
  for (const part of parts) {
    if (part.type !== "literal") result[part.type] = part.value;
  }
  return result;
}

function zonedParts(date, timeZone) {
  const raw = partsToObject(formatterFor(timeZone).formatToParts(date));
  return {
    year: Number(raw.year),
    month: Number(raw.month),
    day: Number(raw.day),
    hour: Number(raw.hour),
    minute: Number(raw.minute),
    second: Number(raw.second),
  };
}

export function isValidCalendarTimeZone(value) {
  if (typeof value !== "string" || !value.trim()) return false;
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: value.trim() }).format(0);
    return true;
  } catch {
    return false;
  }
}

function utcDayNumber(year, month, day) {
  return Math.floor(Date.UTC(year, month - 1, day) / DAY_MS);
}

function shiftCivilDay(parts, amount) {
  const date = new Date(Date.UTC(parts.year, parts.month - 1, parts.day + amount));
  return { year: date.getUTCFullYear(), month: date.getUTCMonth() + 1, day: date.getUTCDate() };
}

function zonedDateTimeToInstant(year, month, day, hour, timeZone) {
  const target = Date.UTC(year, month - 1, day, hour, 0, 0);
  let instant = target;
  for (let attempt = 0; attempt < 4; attempt += 1) {
    const local = zonedParts(new Date(instant), timeZone);
    const asUtc = Date.UTC(
      local.year,
      local.month - 1,
      local.day,
      local.hour,
      local.minute,
      local.second,
    );
    const correction = asUtc - target;
    if (correction === 0) break;
    instant -= correction;
  }
  return new Date(instant);
}

function parseLunar(date, timeZone) {
  const raw = partsToObject(chineseFormatterFor(timeZone).formatToParts(date));
  const monthMatch = /^(\d+)(bis)?$/.exec(raw.month || "");
  const month = monthMatch ? Number(monthMatch[1]) : Number.NaN;
  return {
    month,
    day: Number(raw.day),
    leap: Boolean(monthMatch?.[2]),
  };
}

function regularLunar(parts, month, firstDay, lastDay) {
  return !parts.leap && parts.month === month && parts.day >= firstDay && parts.day <= lastDay;
}

function gregorianWindow(parts, month, firstDay, lastDay) {
  return parts.month === month && parts.day >= firstDay && parts.day <= lastDay;
}

function julianDay(date) {
  return date.getTime() / DAY_MS + 2440587.5;
}

function normalizeDegrees(value) {
  return ((value % 360) + 360) % 360;
}

// Apparent geocentric solar longitude, using the compact solar-position
// equations from Astronomical Algorithms. Accuracy is comfortably within a
// minute for the 20th and 21st centuries, which is ample for a civil date.
function apparentSolarLongitude(date) {
  const t = (julianDay(date) - 2451545) / 36525;
  const meanLongitude = normalizeDegrees(280.46646 + t * (36000.76983 + t * 0.0003032));
  const meanAnomaly = normalizeDegrees(357.52911 + t * (35999.05029 - 0.0001537 * t));
  const radians = Math.PI / 180;
  const equationOfCenter =
    (1.914602 - t * (0.004817 + 0.000014 * t)) * Math.sin(meanAnomaly * radians) +
    (0.019993 - 0.000101 * t) * Math.sin(2 * meanAnomaly * radians) +
    0.000289 * Math.sin(3 * meanAnomaly * radians);
  const omega = 125.04 - 1934.136 * t;
  return normalizeDegrees(
    meanLongitude + equationOfCenter - 0.00569 - 0.00478 * Math.sin(omega * radians),
  );
}

function solarLongitudeInstant(year, targetLongitude) {
  const isQingming = targetLongitude === 15;
  const start = Date.UTC(year, isQingming ? 3 : 11, isQingming ? 1 : 17, 0, 0, 0);
  const end = Date.UTC(year, isQingming ? 3 : 11, isQingming ? 8 : 24, 0, 0, 0);
  let low = start;
  let high = end;
  for (let index = 0; index < 44; index += 1) {
    const middle = (low + high) / 2;
    const delta = normalizeDegrees(apparentSolarLongitude(new Date(middle)) - targetLongitude + 180) - 180;
    if (delta >= 0) high = middle;
    else low = middle;
  }
  return new Date((low + high) / 2);
}

function solarTermCivilDate(year, term, timeZone) {
  const key = `${year}|${term}|${timeZone}`;
  let cached = solarTermCache.get(key);
  if (!cached) {
    const target = term === "qingming" ? 15 : 270;
    cached = zonedParts(solarLongitudeInstant(year, target), timeZone);
    solarTermCache.set(key, cached);
  }
  return cached;
}

function normalizePriority(priority) {
  const output = [];
  if (Array.isArray(priority)) {
    for (const id of priority) {
      if (typeof id === "string" && id in HOLIDAY_RULES && !output.includes(id)) output.push(id);
    }
  }
  for (const id of DEFAULT_CALENDAR_PRIORITY) {
    if (!output.includes(id)) output.push(id);
  }
  return output;
}

function normalizeAvailableSkins(value) {
  if (!Array.isArray(value)) return null;
  const skins = value.filter((id) => typeof id === "string" && id);
  return skins.length ? new Set(skins) : null;
}

export function resolveHolidaySelection(date = new Date(), options = {}) {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) {
    throw new TypeError("[inkstone] calendar date must be a valid Date");
  }

  const requestedZone = typeof options.timeZone === "string" ? options.timeZone.trim() : "";
  const timeZone = isValidCalendarTimeZone(requestedZone) ? requestedZone : DEFAULT_CALENDAR_TIME_ZONE;
  const available = normalizeAvailableSkins(options.availableSkins);
  const parts = zonedParts(date, timeZone);
  const civil = { year: parts.year, month: parts.month, day: parts.day };
  const dayNumber = utcDayNumber(civil.year, civil.month, civil.day);
  const lunar = (offset) => {
    const target = shiftCivilDay(civil, offset);
    return parseLunar(zonedDateTimeToInstant(target.year, target.month, target.day, 12, timeZone), timeZone);
  };
  const solarTermDay = (term) => {
    const termParts = solarTermCivilDate(civil.year, term, timeZone);
    return utcDayNumber(termParts.year, termParts.month, termParts.day);
  };
  const context = { parts: civil, dayNumber, lunar, solarTermDay };

  for (const holiday of normalizePriority(options.priority)) {
    const rule = HOLIDAY_RULES[holiday];
    if (!rule || (available && !available.has(rule.skin))) continue;
    if (rule.matches(context)) {
      return Object.freeze({
        skin: rule.skin,
        holiday,
        label: rule.label,
        date: `${String(civil.year).padStart(4, "0")}-${String(civil.month).padStart(2, "0")}-${String(civil.day).padStart(2, "0")}`,
        timeZone,
      });
    }
  }

  const requestedFallback = typeof options.fallback === "string" ? options.fallback : "";
  const fallback = requestedFallback && (!available || available.has(requestedFallback))
    ? requestedFallback
    : available?.has("default") ? "default" : available?.values().next().value || "default";
  return Object.freeze({
    skin: fallback,
    holiday: null,
    label: "日常",
    date: `${String(civil.year).padStart(4, "0")}-${String(civil.month).padStart(2, "0")}-${String(civil.day).padStart(2, "0")}`,
    timeZone,
  });
}

export function millisecondsUntilNextCalendarDay(date = new Date(), timeZone = DEFAULT_CALENDAR_TIME_ZONE) {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) {
    throw new TypeError("[inkstone] calendar date must be a valid Date");
  }
  const zone = isValidCalendarTimeZone(timeZone) ? timeZone.trim() : DEFAULT_CALENDAR_TIME_ZONE;
  const today = zonedParts(date, zone);
  const tomorrow = shiftCivilDay(today, 1);
  const nextMidnight = zonedDateTimeToInstant(
    tomorrow.year,
    tomorrow.month,
    tomorrow.day,
    0,
    zone,
  );
  return Math.max(1000, nextMidnight.getTime() - date.getTime());
}

export function getHolidayRule(id) {
  return id && id in HOLIDAY_RULES ? HOLIDAY_RULES[id] : null;
}
