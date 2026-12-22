import { drawBody } from "../accessories/body.js";
import {
  nationalBackpackAccessory,
  nationalStarAccessory,
} from "../accessories/festival-wear.js";
import { defineSkin } from "../core/skin-definition.js";

const nationalDaySkin = defineSkin({
  id: "national-day",
  label: "国庆",
  season: "autumn",
  body: drawBody,
  accessories: [nationalBackpackAccessory, nationalStarAccessory],
});

export default nationalDaySkin;
