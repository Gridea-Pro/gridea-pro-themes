import { drawBody } from "../accessories/body.js";
import { defineSkin } from "../core/skin-definition.js";

const defaultSkin = defineSkin({
  id: "default",
  label: "Everyday",
  season: null,
  body: drawBody,
  accessories: [],
});

export default defaultSkin;
