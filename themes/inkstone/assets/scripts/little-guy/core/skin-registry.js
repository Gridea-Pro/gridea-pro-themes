import { isSkinDefinition } from "./skin-definition.js";

const host = typeof window === "undefined" ? globalThis : window;
const registry = host.littleGuySkins || (host.littleGuySkins = Object.create(null));
const registrationOrder = [];

export function registerSkin(skin, { replace = true } = {}) {
  if (!isSkinDefinition(skin)) {
    console.warn("[inkstone] little-guy skin rejected: define it with defineSkin().");
    return null;
  }
  if (registry[skin.id] && !replace) return registry[skin.id];
  if (!registry[skin.id]) registrationOrder.push(skin.id);
  registry[skin.id] = skin;
  return skin;
}

export function registerSkins(skins, options) {
  for (const skin of skins || []) registerSkin(skin, options);
  return getRegisteredSkinIds();
}

export function getRegisteredSkin(id) {
  return id ? registry[id] || null : null;
}

export function hasRegisteredSkin(id) {
  return Boolean(getRegisteredSkin(id));
}

export function getRegisteredSkinIds() {
  const known = registrationOrder.filter((id) => registry[id]);
  for (const id of Object.keys(registry)) {
    if (registry[id] && !known.includes(id)) known.push(id);
  }
  return known;
}

export function getRegisteredSkins() {
  return getRegisteredSkinIds().map((id) => registry[id]);
}
