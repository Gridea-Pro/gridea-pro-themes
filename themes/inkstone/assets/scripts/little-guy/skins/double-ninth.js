import { drawBody } from "../accessories/body.js";
import { doubleNinthStaffAccessory } from "../accessories/festival-handheld.js";
import { zhuyuSprigAccessory } from "../accessories/festival-headwear.js";
import { defineSkin } from "../core/skin-definition.js";

const doubleNinthSkin = defineSkin({
  id: "double-ninth",
  label: "重阳",
  season: "autumn",
  body: drawBody,
  accessories: [zhuyuSprigAccessory, doubleNinthStaffAccessory],
});

export default doubleNinthSkin;
