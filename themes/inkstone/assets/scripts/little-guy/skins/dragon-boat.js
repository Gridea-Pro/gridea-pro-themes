import { drawBody } from "../accessories/body.js";
import { leafCapAccessory } from "../accessories/festival-headwear.js";
import { dragonBoatCordAccessory } from "../accessories/festival-wear.js";
import { defineSkin } from "../core/skin-definition.js";

const dragonBoatSkin = defineSkin({
  id: "dragon-boat",
  label: "端午",
  season: "summer",
  body: drawBody,
  accessories: [leafCapAccessory, dragonBoatCordAccessory],
});

export default dragonBoatSkin;
