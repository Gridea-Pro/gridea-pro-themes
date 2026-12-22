import "./core/engine.js";
import { LITTLE_GUY_BEHAVIORS, sanitizeGuyConfig } from "./core/config.js";
import {
  millisecondsUntilNextCalendarDay,
  resolveHolidaySelection,
} from "./core/holiday-calendar.js";
import {
  getRegisteredSkin,
  getRegisteredSkinIds,
  getRegisteredSkins,
  hasRegisteredSkin,
  registerSkins,
} from "./core/skin-registry.js";
import { builtInSkins } from "./skins/index.js";

registerSkins(builtInSkins);

const MAX_CALENDAR_CHECK_MS = 6 * 60 * 60 * 1000;
const LITTLE_GUY_ACTIONS = Object.freeze([
  "greet", "wave", "jump", "dance", "read", "sneeze", "sleep", "wake",
  "climb", "poke", "runTo", "walkTo", "sit", "cartwheel", "hook", "sprint", "say",
]);

function configWarning(message) {
  console.warn(`[inkstone] little-guy configuration: ${message}`);
}

function isPlainObject(value) {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function readConfig() {
  const node = document.getElementById("little-guy-config");
  if (!node) return null;
  try {
    const value = JSON.parse(node.textContent || "{}");
    return sanitizeGuyConfig(value, {
      skins: getRegisteredSkinIds(),
      onWarning: configWarning,
    });
  } catch (error) {
    console.warn("[inkstone] little-guy configuration is invalid JSON; using defaults.", error);
    return null;
  }
}

function installController() {
  const loaded = readConfig();
  let config = loaded || sanitizeGuyConfig(null, { skins: getRegisteredSkinIds() });
  let enabled = config.enabled;
  let guy = null;
  let idleHandle = null;
  let idleKind = null;
  let calendarTimer = null;

  const resolveCurrentCalendar = () => resolveHolidaySelection(new Date(), {
    timeZone: config.calendar.timeZone,
    fallback: config.calendar.fallback,
    priority: config.calendar.priority,
    availableSkins: getRegisteredSkinIds(),
  });

  let calendarSelection = resolveCurrentCalendar();
  let activeSkin = config.calendar.enabled ? calendarSelection.skin : config.skin;

  const engineOptions = () => ({
    skin: activeSkin,
    color: config.color,
    size: config.size,
    energy: config.energy,
    adventure: config.adventure,
    draggable: config.draggable,
    reducedMotion: config.reducedMotion,
    zIndex: config.zIndex,
    everyLine: config.everyLine,
    selector: config.selector,
    start: config.start,
    behaviors: { ...config.behaviors },
  });

  const cancelScheduled = () => {
    if (idleHandle == null) return;
    if (idleKind === "idle" && typeof window.cancelIdleCallback === "function") {
      window.cancelIdleCallback(idleHandle);
    } else {
      clearTimeout(idleHandle);
    }
    idleHandle = null;
    idleKind = null;
  };

  const cancelCalendarCheck = () => {
    if (calendarTimer == null) return;
    clearTimeout(calendarTimer);
    calendarTimer = null;
  };

  const updateCalendarSelection = () => {
    const previousDate = calendarSelection.date;
    const previousSkin = activeSkin;
    calendarSelection = resolveCurrentCalendar();
    activeSkin = calendarSelection.skin;
    if (guy && (previousDate !== calendarSelection.date || previousSkin !== activeSkin)) {
      guy.set({ skin: activeSkin });
    }
    return calendarSelection;
  };

  const scheduleCalendarCheck = () => {
    cancelCalendarCheck();
    if (!enabled || !config.calendar.enabled) return;
    let delay = MAX_CALENDAR_CHECK_MS;
    try {
      delay = millisecondsUntilNextCalendarDay(new Date(), config.calendar.timeZone);
    } catch (error) {
      console.warn("[inkstone] little-guy calendar check could not be scheduled.", error);
    }
    // A capped check also recovers after sleep, clock changes, and throttled tabs.
    calendarTimer = window.setTimeout(() => {
      calendarTimer = null;
      if (!enabled || !config.calendar.enabled) return;
      updateCalendarSelection();
      scheduleCalendarCheck();
    }, Math.min(delay + 500, MAX_CALENDAR_CHECK_MS));
  };

  const destroyGuy = () => {
    if (window.littleGuy && typeof window.littleGuy.destroy === "function") {
      window.littleGuy.destroy();
    }
    guy = null;
  };

  const createGuy = () => {
    if (guy || !window.littleGuy) return guy;
    try {
      guy = window.littleGuy.init(engineOptions());
    } catch (error) {
      console.error("[inkstone] failed to initialize little-guy.", error);
      guy = null;
    }
    return guy;
  };

  const scheduleGuy = () => {
    if (guy || idleHandle != null || !enabled) return;
    const run = () => {
      idleHandle = null;
      idleKind = null;
      if (enabled) createGuy();
    };
    if (typeof window.requestIdleCallback === "function") {
      idleKind = "idle";
      idleHandle = window.requestIdleCallback(run, { timeout: 1200 });
    } else {
      idleKind = "timeout";
      idleHandle = window.setTimeout(run, 80);
    }
  };

  const syncButtons = () => {
    document.querySelectorAll('[data-action="little-guy"]').forEach((button) => {
      button.setAttribute("aria-pressed", String(enabled));
    });
  };

  const api = {
    enable() {
      enabled = true;
      cancelScheduled();
      if (config.calendar.enabled) updateCalendarSelection();
      syncButtons();
      createGuy();
      scheduleCalendarCheck();
      return api;
    },

    disable() {
      enabled = false;
      cancelScheduled();
      cancelCalendarCheck();
      destroyGuy();
      syncButtons();
      return api;
    },

    toggle() {
      return enabled ? api.disable() : api.enable();
    },

    refresh() {
      if (guy) guy.refresh();
      return api;
    },

    set(options = {}) {
      if (!options || typeof options !== "object") return api;
      const requested = { ...options };
      const hadCalendarPatch = Object.prototype.hasOwnProperty.call(requested, "calendar");
      let hasRequestedSkin = Object.prototype.hasOwnProperty.call(requested, "skin");

      if (hasRequestedSkin) {
        const skin = requested.skin == null ? "default" : String(requested.skin);
        if (hasRegisteredSkin(skin)) requested.skin = skin;
        else {
          configWarning(`unknown skin ${JSON.stringify(skin)}; keeping "${activeSkin}".`);
          delete requested.skin;
          hasRequestedSkin = false;
        }
      }

      if (Object.prototype.hasOwnProperty.call(requested, "size")) {
        const size = requested.size;
        if (typeof size !== "number" || !Number.isFinite(size)) {
          configWarning('"size" must be a finite number; keeping the current size.');
          delete requested.size;
        }
      }

      // An explicit skin chooses manual mode. Passing calendar.enabled = true in
      // the same call is an explicit request to keep automatic mode instead.
      const calendarPatch = requested.calendar;
      const keepsCalendarEnabled = isPlainObject(calendarPatch) && calendarPatch.enabled === true;
      if (hasRequestedSkin && !keepsCalendarEnabled) {
        requested.calendar = isPlainObject(calendarPatch)
          ? { ...calendarPatch, enabled: false }
          : { ...config.calendar, enabled: false };
      }

      const previousSize = config.size;
      const wasCalendarEnabled = config.calendar.enabled;
      const merged = {
        ...config,
        ...requested,
        enabled,
        skin: requested.skin ?? config.skin,
      };
      if (Object.prototype.hasOwnProperty.call(requested, "calendar")) {
        merged.calendar = isPlainObject(requested.calendar)
          ? { ...config.calendar, ...requested.calendar }
          : requested.calendar;
      } else {
        merged.calendar = { ...config.calendar };
      }
      if (requested.behaviors && typeof requested.behaviors === "object") {
        merged.behaviors = { ...config.behaviors, ...requested.behaviors };
      }

      config = sanitizeGuyConfig(merged, {
        skins: getRegisteredSkinIds(),
        onWarning: configWarning,
      });

      calendarSelection = resolveCurrentCalendar();
      const calendarModeChanged = wasCalendarEnabled !== config.calendar.enabled;
      const calendarConfigChanged = hadCalendarPatch || calendarModeChanged;

      if (config.calendar.enabled) {
        activeSkin = calendarSelection.skin;
      } else if (hasRequestedSkin) {
        activeSkin = config.skin;
      } else if (wasCalendarEnabled) {
        // Turning the calendar off leaves the currently displayed skin in place.
        config.skin = activeSkin;
      } else {
        activeSkin = config.skin;
      }

      if (calendarConfigChanged) {
        if (config.calendar.enabled) scheduleCalendarCheck();
        else cancelCalendarCheck();
      }

      if (config.size !== previousSize) {
        if (guy) destroyGuy();
        if (enabled) createGuy();
        return api;
      }

      if (guy) {
        const update = {};
        if (hasRequestedSkin || (calendarConfigChanged && config.calendar.enabled)) {
          update.skin = activeSkin;
        }
        if (Object.prototype.hasOwnProperty.call(requested, "behaviors")) update.behaviors = { ...config.behaviors };
        for (const key of ["energy", "adventure", "color", "everyLine"]) {
          if (Object.prototype.hasOwnProperty.call(requested, key)) update[key] = config[key];
        }
        if (Object.keys(update).length) guy.set(update);
      }
      return api;
    },

    actions() {
      return [...LITTLE_GUY_ACTIONS];
    },

    action(name, ...args) {
      if (typeof name !== "string" || !LITTLE_GUY_ACTIONS.includes(name) || !enabled) return false;
      const active = guy || createGuy();
      if (!active || typeof active[name] !== "function") return false;
      return active[name](...args);
    },

    skins() {
      return getRegisteredSkins().map((skin) => ({
        id: skin.id,
        label: skin.label,
        season: skin.season,
        accessories: [...skin.accessories],
      }));
    },

    state() {
      return {
        enabled,
        initialized: Boolean(guy),
        skin: activeSkin,
        size: config.size,
        engine: guy ? guy.state() : null,
        calendar: {
          enabled: config.calendar.enabled,
          timeZone: config.calendar.timeZone,
          fallback: config.calendar.fallback,
          priority: [...config.calendar.priority],
          holiday: calendarSelection.holiday,
          label: calendarSelection.label,
          date: calendarSelection.date,
        },
      };
    },
  };

  document.querySelectorAll('[data-action="little-guy"]').forEach((button) => {
    button.addEventListener("click", () => api.toggle());
  });

  document.addEventListener("themechange", () => {
    if (!guy) return;
    // Accessories use the active palette; the body keeps its paper-cutout
    // ink and fill. Reapply the configured ink so a custom color survives.
    guy.set({ color: config.color });
    guy.refresh();
  });

  const resyncCalendar = () => {
    if (!enabled || !config.calendar.enabled) return;
    updateCalendarSelection();
    scheduleCalendarCheck();
  };
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) resyncCalendar();
  });
  window.addEventListener("focus", resyncCalendar);

  syncButtons();
  if (enabled) {
    if (config.lazy === false) createGuy();
    else scheduleGuy();
    scheduleCalendarCheck();
  }

  return api;
}

if (!window.inkstoneLittleGuy) {
  window.inkstoneLittleGuy = installController();
}

export { LITTLE_GUY_BEHAVIORS, getRegisteredSkin };
export default window.inkstoneLittleGuy;
