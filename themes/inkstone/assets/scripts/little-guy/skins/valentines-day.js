import { drawBody } from "../accessories/body.js";
import { loveLetterAccessory } from "../accessories/festival-handheld.js";
import { valentinesBowAccessory } from "../accessories/festival-wear.js";
import { defineSkin } from "../core/skin-definition.js";

const valentinesDaySkin = defineSkin({
  id: "valentines-day",
  label: "情人节",
  season: "winter",
  body: drawBody,
  accessories: [valentinesBowAccessory, loveLetterAccessory],
});

export default valentinesDaySkin;
