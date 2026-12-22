import { drawBody } from "../accessories/body.js";
import { bunnyEarsAccessory } from "../accessories/festival-headwear.js";
import { mooncakeAccessory } from "../accessories/festival-handheld.js";
import { midAutumnMoonBroochAccessory } from "../accessories/festival-wear.js";
import { defineSkin } from "../core/skin-definition.js";

const midAutumnSkin = defineSkin({
  id: "mid-autumn",
  label: "中秋",
  season: "autumn",
  body: drawBody,
  accessories: [bunnyEarsAccessory, midAutumnMoonBroochAccessory, mooncakeAccessory],
});

export default midAutumnSkin;
