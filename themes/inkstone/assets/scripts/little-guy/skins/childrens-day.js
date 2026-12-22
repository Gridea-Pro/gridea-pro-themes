import { drawBody } from "../accessories/body.js";
import { pinwheelAccessory } from "../accessories/festival-handheld.js";
import { defineSkin } from "../core/skin-definition.js";

const childrensDaySkin = defineSkin({
  id: "childrens-day",
  label: "儿童节",
  season: "summer",
  body: drawBody,
  accessories: [pinwheelAccessory],
});

export default childrensDaySkin;
