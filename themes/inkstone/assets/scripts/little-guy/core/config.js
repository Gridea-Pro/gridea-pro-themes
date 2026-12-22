import {
  CALENDAR_HOLIDAY_IDS,
  DEFAULT_CALENDAR_PRIORITY,
  DEFAULT_CALENDAR_TIME_ZONE,
  isValidCalendarTimeZone,
} from "./holiday-calendar.js";

export const LITTLE_GUY_BEHAVIORS = Object.freeze({
  climb: true,
  jump: true,
  sit: true,
  hopOff: true,
  cursor: true,
  dropIn: true,
  cartwheel: true,
  sprint: true,
  trip: true,
  hook: true,
  swing: true,
  ragdoll: true,
  slide: true,
  dizzy: true,
  panic: true,
  fidget: true,
  startle: true,
  brace: true,
  talk: true,
  poke: true,
  call: true,
  skittish: true,
});

export const LITTLE_GUY_CALENDAR_DEFAULTS = Object.freeze({
  enabled: false,
  timeZone: DEFAULT_CALENDAR_TIME_ZONE,
  fallback: "default",
  priority: DEFAULT_CALENDAR_PRIORITY,
});

export const LITTLE_GUY_CONFIG_DEFAULTS = Object.freeze({
  enabled: false,
  skin: "default",
  selector: ".content h1, .content h2, .content h3, .content h4, .content h5, .content h6, .content p, .content li, .content blockquote, .content dt, .content dd, .content figcaption",
  start: ".content h1",
  color: null,
  size: 0.85,
  energy: 0.25,
  adventure: 0.2,
  draggable: true,
  reducedMotion: "respect",
  zIndex: 30,
  everyLine: true,
  lazy: true,
  calendar: LITTLE_GUY_CALENDAR_DEFAULTS,
});

const NUMBER_LIMITS = Object.freeze({
  size: [0.5, 3],
  energy: [0, 1],
  adventure: [0, 1],
  zIndex: [-2147483648, 2147483647],
});

function isPlainObject(value) {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function normalizeCalendar(raw, availableSkins, warn) {
  const calendar = {
    enabled: LITTLE_GUY_CALENDAR_DEFAULTS.enabled,
    timeZone: LITTLE_GUY_CALENDAR_DEFAULTS.timeZone,
    fallback: availableSkins.includes("default") ? "default" : availableSkins[0],
    priority: [...DEFAULT_CALENDAR_PRIORITY],
  };
  if (raw === undefined) return calendar;
  if (!isPlainObject(raw)) {
    warn('"calendar" must be an object; using manual skin selection.');
    return calendar;
  }

  if (raw.enabled !== undefined) {
    if (typeof raw.enabled === "boolean") calendar.enabled = raw.enabled;
    else warn('"calendar.enabled" must be a boolean; using false.');
  }

  if (raw.timeZone !== undefined) {
    if (isValidCalendarTimeZone(raw.timeZone)) calendar.timeZone = raw.timeZone.trim();
    else warn(`unknown calendar time zone ${JSON.stringify(raw.timeZone)}; using "${DEFAULT_CALENDAR_TIME_ZONE}".`);
  }

  if (raw.fallback !== undefined) {
    if (typeof raw.fallback === "string" && availableSkins.includes(raw.fallback)) {
      calendar.fallback = raw.fallback;
    } else {
      warn(`unknown calendar fallback ${JSON.stringify(raw.fallback)}; using "${calendar.fallback}".`);
    }
  }

  if (raw.priority !== undefined) {
    if (!Array.isArray(raw.priority)) {
      warn('"calendar.priority" must be an array of holiday ids; using the default order.');
    } else {
      const ordered = [];
      for (const value of raw.priority) {
        if (typeof value !== "string" || !CALENDAR_HOLIDAY_IDS.includes(value)) {
          warn(`unknown calendar holiday ${JSON.stringify(value)} ignored.`);
        } else if (!ordered.includes(value)) {
          ordered.push(value);
        }
      }
      for (const id of DEFAULT_CALENDAR_PRIORITY) {
        if (!ordered.includes(id)) ordered.push(id);
      }
      if (ordered.length) calendar.priority = ordered;
    }
  }

  return calendar;
}

export function sanitizeGuyConfig(raw, { skins = ["default"], onWarning = null } = {}) {
  const warn = typeof onWarning === "function" ? onWarning : () => {};
  const source = isPlainObject(raw) ? raw : {};
  if (raw != null && !isPlainObject(raw)) warn("configuration must be a JSON object; using defaults.");

  const config = {
    ...LITTLE_GUY_CONFIG_DEFAULTS,
    behaviors: { ...LITTLE_GUY_BEHAVIORS },
  };
  const availableSkins = Array.isArray(skins) && skins.length ? skins : ["default"];

  if (source.enabled !== undefined) {
    if (typeof source.enabled === "boolean") config.enabled = source.enabled;
    else warn('"enabled" must be a boolean; using false.');
  }

  if (source.skin !== undefined) {
    if (typeof source.skin === "string" && availableSkins.includes(source.skin)) config.skin = source.skin;
    else {
      config.skin = availableSkins.includes("default") ? "default" : availableSkins[0];
      warn(`unknown skin ${JSON.stringify(source.skin)}; using "${config.skin}".`);
    }
  }

  for (const key of ["selector", "start"]) {
    if (source[key] === undefined) continue;
    if (typeof source[key] === "string" && source[key].trim()) config[key] = source[key];
    else warn(`"${key}" must be a non-empty string; using the default.`);
  }

  if (source.color !== undefined) {
    if (source.color === null || (typeof source.color === "string" && source.color.trim())) {
      config.color = source.color;
    } else warn('"color" must be a CSS color string or null; using the text color.');
  }

  for (const [key, [minimum, maximum]] of Object.entries(NUMBER_LIMITS)) {
    if (source[key] === undefined) continue;
    const value = source[key];
    if (typeof value !== "number" || !Number.isFinite(value)) {
      warn(`"${key}" must be a finite number; using ${LITTLE_GUY_CONFIG_DEFAULTS[key]}.`);
      continue;
    }
    const bounded = Math.max(minimum, Math.min(maximum, value));
    if (bounded !== value) warn(`"${key}" must be between ${minimum} and ${maximum}; clamping to ${bounded}.`);
    config[key] = key === "zIndex" ? Math.trunc(bounded) : bounded;
  }

  for (const key of ["draggable", "everyLine", "lazy"]) {
    if (source[key] === undefined) continue;
    if (typeof source[key] === "boolean") config[key] = source[key];
    else warn(`"${key}" must be a boolean; using ${LITTLE_GUY_CONFIG_DEFAULTS[key]}.`);
  }

  if (source.reducedMotion !== undefined) {
    if (source.reducedMotion === "respect" || source.reducedMotion === "ignore") {
      config.reducedMotion = source.reducedMotion;
    } else warn('"reducedMotion" must be "respect" or "ignore"; using "respect".');
  }

  if (source.behaviors !== undefined) {
    if (!isPlainObject(source.behaviors)) {
      warn('"behaviors" must be an object; using the default behavior set.');
    } else {
      for (const [name, value] of Object.entries(source.behaviors)) {
        if (!(name in LITTLE_GUY_BEHAVIORS)) {
          warn(`unknown behavior "${name}" ignored.`);
          continue;
        }
        if (typeof value === "boolean") config.behaviors[name] = value;
        else warn(`behavior "${name}" must be a boolean; using ${LITTLE_GUY_BEHAVIORS[name]}.`);
      }
    }
  }

  config.calendar = normalizeCalendar(source.calendar, availableSkins, warn);
  return config;
}
