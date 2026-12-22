import { drawBody } from "../accessories/body.js";
import {
  newYearHatAccessory,
  newYearStarAccessory,
} from "../accessories/festival-headwear.js";
import { defineSkin } from "../core/skin-definition.js";

const newYearSkin = defineSkin({
  id: "new-year",
  label: "元旦",
  season: "winter",
  body: drawBody,
  accessories: [newYearHatAccessory, newYearStarAccessory],
});

export default newYearSkin;
