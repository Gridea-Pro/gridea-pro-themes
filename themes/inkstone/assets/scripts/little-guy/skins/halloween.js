import { drawBody } from "../accessories/body.js";
import { wizardHatAccessory } from "../accessories/festival-headwear.js";
import { halloweenBatAccessory } from "../accessories/festival-wear.js";
import { defineSkin } from "../core/skin-definition.js";

const halloweenSkin = defineSkin({
  id: "halloween",
  label: "万圣夜",
  season: "autumn",
  body: drawBody,
  accessories: [wizardHatAccessory, halloweenBatAccessory],
});

export default halloweenSkin;
