import { drawBody } from "../accessories/body.js";
import { qixiStarAccessory } from "../accessories/festival-handheld.js";
import { defineSkin } from "../core/skin-definition.js";

const qixiSkin = defineSkin({
  id: "qixi",
  label: "七夕",
  season: "summer",
  body: drawBody,
  accessories: [qixiStarAccessory],
});

export default qixiSkin;
