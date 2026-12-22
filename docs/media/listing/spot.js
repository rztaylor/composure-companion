// Dims each capture on a slide except what the slide is about: the menu or panel and the button that
// opens it, or a block with its menu. The dimming is drawn here; the capture under it is unchanged. Rectangles are x y width height in the
// capture's own points, by shot, so every frame showing that shot agrees; check them after retaking the
// captures (scripts/capture-listing.mjs). A frame with data-spot="off" is left alone.
const SPOTS = {
  "style-menu": [[360, 71, 182, 268], [516, 46, 27, 25]],
  "width-menu": [[471, 71, 100, 86], [544, 46, 27, 25]],
  "block-image": [[32, 209, 561, 219], [492, 249, 109, 41]],
  "block-callout": [[29, 735, 568, 101]],
  tables: [[568, 88, 318, 600]],
};
for (const el of document.querySelectorAll("[data-shot]")) {
  const spots = SPOTS[el.dataset.shot];
  if (!spots || el.dataset.spot === "off") continue;
  const [cx, cy, cw] = el.dataset.crop.split(" ").map(Number);
  const w = el.clientWidth, h = el.clientHeight, s = w / cw, r = 5 * s;
  const hole = ([x, y, bw, bh]) => {
    const l = (x - cx) * s, t = (y - cy) * s, W = bw * s, H = bh * s;
    return `<rect x="${l}" y="${t}" width="${W}" height="${H}" rx="${r}" fill="black"/>`;
  };
  const id = `spot-${Math.random().toString(36).slice(2)}`;
  const layer = document.createElement("div");
  layer.className = `spot ${el.dataset.split}`;
  layer.innerHTML = `<svg width="${w}" height="${h}"><mask id="${id}"><rect width="${w}" height="${h}" fill="white"/>${spots.map(hole).join("")}</mask><rect width="${w}" height="${h}" fill="currentColor" mask="url(#${id})"/></svg>`;
  el.append(layer);
}
