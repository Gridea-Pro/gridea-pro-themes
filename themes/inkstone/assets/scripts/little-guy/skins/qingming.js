import { drawBody } from "../accessories/body.js";
import { umbrellaAccessory } from "../accessories/festival-handheld.js";
import { defineSkin } from "../core/skin-definition.js";

const qingmingSkin = defineSkin({
  id: "qingming",
  label: "清明",
  season: "spring",
  body: drawBody,
  accessories: [umbrellaAccessory],
});

export default qingmingSkin;
