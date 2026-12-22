import { drawBody } from "../accessories/body.js";
import { bellAccessory } from "../accessories/bell.js";
import { santaHatAccessory } from "../accessories/santa-hat.js";
import { scarfAccessory } from "../accessories/scarf.js";
import { defineSkin } from "../core/skin-definition.js";

const christmasSkin = defineSkin({
  id: "christmas",
  label: "Christmas",
  season: "winter",
  body: drawBody,
  accessories: [
    santaHatAccessory,
    scarfAccessory,
    bellAccessory,
  ],
});

export default christmasSkin;
