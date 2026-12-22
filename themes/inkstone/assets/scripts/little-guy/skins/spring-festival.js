import { drawBody } from "../accessories/body.js";
import { springCapAccessory } from "../accessories/festival-headwear.js";
import { springCollarAccessory } from "../accessories/festival-wear.js";
import { defineSkin } from "../core/skin-definition.js";

const springFestivalSkin = defineSkin({
  id: "spring-festival",
  label: "春节",
  season: "winter",
  body: drawBody,
  accessories: [springCapAccessory, springCollarAccessory],
});

export default springFestivalSkin;
