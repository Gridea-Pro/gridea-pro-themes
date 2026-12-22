import { drawBody } from "../accessories/body.js";
import { lanternAccessory } from "../accessories/festival-handheld.js";
import { defineSkin } from "../core/skin-definition.js";

const lanternFestivalSkin = defineSkin({
  id: "lantern-festival",
  label: "元宵",
  season: "winter",
  body: drawBody,
  accessories: [lanternAccessory],
});

export default lanternFestivalSkin;
