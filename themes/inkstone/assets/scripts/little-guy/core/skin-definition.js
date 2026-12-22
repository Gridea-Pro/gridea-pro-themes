export const SKIN_STAGES = Object.freeze([
  "behind",
  "neckwear",
  "chest",
  "headwear",
  "charm",
  "handheld",
]);

const STAGE_HOOKS = Object.freeze({
  behind: "drawBehind",
  neckwear: "drawNeckwear",
  chest: "drawChest",
  headwear: "drawHeadwear",
  charm: "drawCharm",
  handheld: "drawHandheld",
});

const ID_PATTERN = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/;

function fail(message) {
  throw new TypeError(`[inkstone] ${message}`);
}

function requireId(value, kind) {
  if (typeof value !== "string" || !ID_PATTERN.test(value)) {
    fail(`${kind} id must use lowercase letters, digits, and single hyphens: ${String(value)}`);
  }
  return value;
}

function normalizeRequires(value, skinId, accessoryId) {
  if (value == null) return Object.freeze([]);
  const list = typeof value === "string" ? [value] : value;
  if (!Array.isArray(list) || list.some((item) => typeof item !== "string" || !item)) {
    fail(`skin "${skinId}" accessory "${accessoryId}" has an invalid requires value`);
  }
  return Object.freeze([...new Set(list)]);
}

function normalizeAccessory(accessory, skinId, index) {
  if (!accessory || typeof accessory !== "object" || Array.isArray(accessory)) {
    fail(`skin "${skinId}" accessory #${index + 1} must be an object`);
  }

  const id = requireId(accessory.id, `skin "${skinId}" accessory`);
  if (typeof accessory.slot !== "string" || !accessory.slot.trim()) {
    fail(`skin "${skinId}" accessory "${id}" must declare a slot`);
  }
  const slot = accessory.slot.trim();
  if (accessory.anchor != null && (typeof accessory.anchor !== "string" || !accessory.anchor.trim())) {
    fail(`skin "${skinId}" accessory "${id}" anchor must be a non-empty string`);
  }
  const anchor = accessory.anchor == null ? slot : accessory.anchor.trim();

  const priority = accessory.priority == null ? 0 : Number(accessory.priority);
  if (!Number.isFinite(priority)) {
    fail(`skin "${skinId}" accessory "${id}" priority must be a finite number`);
  }

  const headroom = accessory.headroom ?? 0;
  if (typeof headroom !== "number" && typeof headroom !== "function") {
    fail(`skin "${skinId}" accessory "${id}" headroom must be a number or function`);
  }
  if (typeof headroom === "number" && (!Number.isFinite(headroom) || headroom < 0)) {
    fail(`skin "${skinId}" accessory "${id}" headroom must be a non-negative finite number`);
  }

  for (const method of ["createState", "updateMotion"]) {
    if (accessory[method] != null && typeof accessory[method] !== "function") {
      fail(`skin "${skinId}" accessory "${id}" ${method} must be a function`);
    }
  }

  const rawLayers = accessory.layers ?? (accessory.layer ? [accessory.layer] : []);
  if (!Array.isArray(rawLayers) || rawLayers.length === 0) {
    fail(`skin "${skinId}" accessory "${id}" must declare at least one draw layer`);
  }

  const layers = rawLayers.map((layer, layerIndex) => {
    if (!layer || typeof layer !== "object" || typeof layer.draw !== "function") {
      fail(`skin "${skinId}" accessory "${id}" layer #${layerIndex + 1} needs a draw function`);
    }
    if (!SKIN_STAGES.includes(layer.stage)) {
      fail(`skin "${skinId}" accessory "${id}" uses unknown stage "${String(layer.stage)}"`);
    }
    const order = layer.order == null ? 0 : Number(layer.order);
    if (!Number.isFinite(order)) {
      fail(`skin "${skinId}" accessory "${id}" layer order must be a finite number`);
    }
    return Object.freeze({ stage: layer.stage, order, draw: layer.draw });
  });

  return Object.freeze({
    id,
    label: typeof accessory.label === "string" && accessory.label.trim() ? accessory.label.trim() : id,
    slot,
    anchor,
    priority,
    requires: normalizeRequires(accessory.requires, skinId, id),
    enabled: accessory.enabled !== false,
    headroom,
    createState: accessory.createState || null,
    updateMotion: accessory.updateMotion || null,
    layers: Object.freeze(layers),
    index,
  });
}

function resolveAccessories(accessories, skinId) {
  const normalized = accessories.map((accessory, index) => normalizeAccessory(accessory, skinId, index));
  const ids = new Set();
  for (const accessory of normalized) {
    if (ids.has(accessory.id)) fail(`skin "${skinId}" declares accessory "${accessory.id}" more than once`);
    ids.add(accessory.id);
  }

  const bySlot = new Map();
  const conflicts = [];
  for (const accessory of normalized) {
    if (!accessory.enabled) continue;
    const current = bySlot.get(accessory.slot);
    if (!current) {
      bySlot.set(accessory.slot, accessory);
      continue;
    }
    if (accessory.priority > current.priority) {
      conflicts.push({ slot: accessory.slot, selected: accessory.id, discarded: current.id });
      bySlot.set(accessory.slot, accessory);
    } else {
      conflicts.push({ slot: accessory.slot, selected: current.id, discarded: accessory.id });
    }
  }

  let selected = [...bySlot.values()].sort((a, b) => a.index - b.index);
  const missingDependencies = [];
  let changed = true;
  while (changed) {
    changed = false;
    const selectedIds = new Set(selected.map((accessory) => accessory.id));
    const next = selected.filter((accessory) => {
      const missing = accessory.requires.filter((dependency) => !selectedIds.has(dependency));
      if (missing.length === 0) return true;
      for (const dependency of missing) {
        missingDependencies.push({ accessory: accessory.id, requires: dependency });
      }
      changed = true;
      return false;
    });
    selected = next;
  }

  return {
    selected: Object.freeze(selected),
    diagnostics: Object.freeze({
      conflicts: Object.freeze(conflicts),
      missingDependencies: Object.freeze(missingDependencies),
    }),
  };
}

function composeState(accessories) {
  return (context = {}) => {
    const state = Object.create(null);
    for (const accessory of accessories) {
      if (!accessory.createState) continue;
      const piece = accessory.createState(context);
      if (piece && typeof piece === "object") Object.assign(state, piece);
    }
    return state;
  };
}

function composeMotionUpdate(accessories) {
  return (context = {}) => {
    for (const accessory of accessories) {
      if (accessory.updateMotion) accessory.updateMotion(context);
    }
  };
}

function composeLayerDraws(accessories, stage) {
  const draws = [];
  let sequence = 0;
  for (const accessory of accessories) {
    for (const layer of accessory.layers) {
      if (layer.stage === stage) draws.push({ ...layer, sequence: sequence++ });
    }
  }
  if (draws.length === 0) return null;
  draws.sort((a, b) => a.order - b.order || a.sequence - b.sequence);
  return (context) => {
    for (const layer of draws) layer.draw(context);
  };
}

function composeHeadroom(accessories, skinId) {
  const accessoryIds = Object.freeze(accessories.map((accessory) => accessory.id));
  return (input) => {
    const S = typeof input === "number" ? input : Number(input?.S);
    const size = Number.isFinite(S) && S > 0 ? S : 1;
    let total = 0;
    for (const accessory of accessories) {
      const raw = typeof accessory.headroom === "function"
        ? accessory.headroom({ S: size, skin: skinId, accessories: accessoryIds })
        : accessory.headroom;
      if (Number.isFinite(raw) && raw > 0) total += raw;
    }
    return total;
  };
}

export function isSkinDefinition(skin) {
  return Boolean(skin && typeof skin === "object" && skin.schemaVersion === 1 && skin.definition === "inkstone-skin");
}

export function defineSkin(definition) {
  if (isSkinDefinition(definition)) return definition;
  if (!definition || typeof definition !== "object" || Array.isArray(definition)) {
    fail("defineSkin expects a skin definition object");
  }

  const id = requireId(definition.id, "skin");
  if (typeof definition.body !== "function") fail(`skin "${id}" must declare a body draw function`);

  const label = typeof definition.label === "string" && definition.label.trim()
    ? definition.label.trim()
    : id;
  if (definition.season != null && (typeof definition.season !== "string" || !definition.season.trim())) {
    fail(`skin "${id}" season must be a non-empty string or null`);
  }
  const season = definition.season == null ? null : definition.season.trim();

  const accessories = definition.accessories ?? [];
  if (!Array.isArray(accessories)) fail(`skin "${id}" accessories must be an array`);
  const { selected, diagnostics } = resolveAccessories(accessories, id);

  const skin = {
    schemaVersion: 1,
    definition: "inkstone-skin",
    id,
    label,
    season,
    body: definition.body,
    accessories: Object.freeze(selected.map((accessory) => accessory.id)),
    anchors: Object.freeze(Object.fromEntries(selected.map((accessory) => [accessory.id, accessory.anchor]))),
    layers: Object.freeze(selected.flatMap((accessory) => accessory.layers.map((layer) => Object.freeze({
      accessory: accessory.id,
      stage: layer.stage,
      order: layer.order,
    })))),
    diagnostics,
    drawBody: definition.body,
    headroom: composeHeadroom(selected, id),
    createState: composeState(selected),
    updateMotion: composeMotionUpdate(selected),
  };

  for (const stage of SKIN_STAGES) {
    const draw = composeLayerDraws(selected, stage);
    if (draw) skin[STAGE_HOOKS[stage]] = draw;
  }

  return Object.freeze(skin);
}
