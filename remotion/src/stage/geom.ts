// Stage geometry. The stage is 1920×1080; the app window (a 1440×900 CSS capture)
// sits on it as a card. Framing boxes from the recorders are in capture CSS px.
export const W = 1920;
export const H = 1080;
export const CARD = { x: 180, y: 52, w: 1560, h: 975 };
export const K = CARD.w / 1440; // stage px per capture CSS px

export type Box = { x: number; y: number; width: number; height: number };
export type Cam = { x: number; y: number; z: number };

export const toStage = (b: Box) => ({ x: CARD.x + b.x * K, y: CARD.y + b.y * K, w: b.width * K, h: b.height * K });

export const union = (...bs: Box[]): Box => {
  const x0 = Math.min(...bs.map((b) => b.x));
  const y0 = Math.min(...bs.map((b) => b.y));
  const x1 = Math.max(...bs.map((b) => b.x + b.width));
  const y1 = Math.max(...bs.map((b) => b.y + b.height));
  return { x: x0, y: y0, width: x1 - x0, height: y1 - y0 };
};

export const pad = (b: Box, px: number, py = px): Box => ({ x: b.x - px, y: b.y - py, width: b.width + 2 * px, height: b.height + 2 * py });

/** Camera that frames a capture box: it fills `fill` of the stage, zoom clamped to [zmin, zmax]. */
export const focus = (b: Box, fill = 0.72, zmax = 1.85, zmin = 1, dx = 0, dy = 0): Cam => {
  const s = toStage(b);
  const z = Math.max(zmin, Math.min(zmax, (W * fill) / s.w, (H * fill) / s.h));
  return { x: s.x + s.w / 2 + dx, y: s.y + s.h / 2 + dy, z };
};

export const HOME: Cam = { x: W / 2, y: H / 2, z: 1 };

/** Keep a camera from showing outside the card when zoomed in: at most 40 / 30 screen px of ground beside it, at any zoom
 *  (below it up to 160 px: the captions' band, so a framing can lift the card's bottom edge above them). */
export const contain = (c: Cam): Cam => {
  const hw = W / 2 / c.z, hh = H / 2 / c.z, mx = 40 / c.z, my = 30 / c.z, below = 160 / c.z;
  const minX = CARD.x - mx + hw, maxX = CARD.x + CARD.w + mx - hw;
  const minY = CARD.y - my + hh, maxY = CARD.y + CARD.h + below - hh;
  return {
    z: c.z,
    x: minX > maxX ? W / 2 : Math.min(maxX, Math.max(minX, c.x)),
    y: minY > maxY ? H / 2 : Math.min(maxY, Math.max(minY, c.y)),
  };
};

/** Lower a camera (raise the picture) until capture row `bottom` (CSS px) sits at or above screen row `screenY`: the
 *  bottom captions start near y 930, and what is typed or read must stay clear of them. */
export const clearCaption = (c: Cam, bottom: number, screenY = 920): Cam => ({ ...c, y: Math.max(c.y, CARD.y + bottom * K - (screenY - H / 2) / c.z) });
