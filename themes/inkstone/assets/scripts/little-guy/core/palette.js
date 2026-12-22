const LIGHT = Object.freeze({
  red: "#B91C1C",
  redDark: "#991B1B",
  trim: "#F5F0E6",
  gold: "#B7892F",
  pine: "#1F5A46",
  blue: "#3D6F86",
  blueDark: "#2E5669",
  slate: "#64777D",
  slateDark: "#48595F",
  cream: "#EADFC8",
  creamDark: "#CDBE9F",
  orange: "#C66A2B",
  orangeDark: "#9B4E20",
  purple: "#604279",
  purpleDark: "#46305C",
  pink: "#B94B6A",
  pinkDark: "#923850",
  jade: "#3C7868",
  jadeDark: "#2C5A4E",
  brown: "#79543D",
  brownDark: "#5C3F2E",
});

// The character body is a paper cutout: keep its ink and paper stable in
// both themes so switching light/dark never inverts the silhouette.
const CHARACTER = Object.freeze({
  ink: "#292524",
  paper: "#FFFEFC",
});

const DARK = Object.freeze({
  red: "#F87171",
  redDark: "#DC5A5A",
  trim: "#E7E5E4",
  gold: "#D6A84A",
  pine: "#6EA88A",
  blue: "#75AFC8",
  blueDark: "#528FA9",
  slate: "#91A7AD",
  slateDark: "#71878D",
  cream: "#E7DCC5",
  creamDark: "#C8B899",
  orange: "#E49357",
  orangeDark: "#C37138",
  purple: "#A88BC0",
  purpleDark: "#81659A",
  pink: "#E1849E",
  pinkDark: "#BF637E",
  jade: "#73B49F",
  jadeDark: "#548F7E",
  brown: "#B48A6C",
  brownDark: "#8E6B52",
});

export function inkstoneCharacterColors() {
  return CHARACTER;
}

export function inkstonePalette(root = document.documentElement) {
  const explicit = root.dataset.theme;
  const dark = explicit === "dark" ||
    (explicit !== "light" && window.matchMedia?.("(prefers-color-scheme: dark)").matches);
  return dark ? DARK : LIGHT;
}
