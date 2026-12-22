import { drawBody } from "../accessories/body.js";
import { knitHatAccessory } from "../accessories/festival-headwear.js";
import { winterScarfAccessory } from "../accessories/festival-wear.js";
import { defineSkin } from "../core/skin-definition.js";

const winterSolsticeSkin = defineSkin({
  id: "winter-solstice",
  label: "冬至",
  season: "winter",
  body: drawBody,
  accessories: [knitHatAccessory, winterScarfAccessory],
});

export default winterSolsticeSkin;
