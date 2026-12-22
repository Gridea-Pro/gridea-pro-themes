import { drawBody } from "../accessories/body.js";
import { laborBackpackAccessory } from "../accessories/festival-wear.js";
import { defineSkin } from "../core/skin-definition.js";

const laborDaySkin = defineSkin({
  id: "labor-day",
  label: "劳动节",
  season: "spring",
  body: drawBody,
  accessories: [laborBackpackAccessory],
});

export default laborDaySkin;
