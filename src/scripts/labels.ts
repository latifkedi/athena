// Places the names of the main branches so that none covers another. The names are rotated, so their real
// (rotated) boxes are compared; upright bounding boxes would report overlaps that nobody can see.
// Works in tree units and touches no DOM, so it can be tested.

export interface Label {
  id: string;
  /** the node the name belongs to */
  x: number;
  y: number;
  /** direction of the text, radians */
  angle: number;
  /** +1: the text starts at the node, -1: it ends there */
  sign: 1 | -1;
  /** offset of the anchor from the node, along and across the text */
  dx: number;
  dy: number;
  w: number;
  h: number;
  /** height of one line; the shifts are measured in it */
  line: number;
}
export interface Box {
  cx: number;
  cy: number;
  hw: number;
  hh: number;
  angle: number;
}

/**
 * [along, across] in line heights, the preferred place first; "along" leads away from the node. The shifts stay
 * small: a name far from its branch would seem to belong to another one.
 */
const TRIES: [number, number][] = [
  [0, 0],
  [0, -0.6],
  [0, 0.6],
  [1, 0],
  [2, 0],
  [0, -1.1],
  [0, 1.1],
  [1.5, -0.6],
  [1.5, 0.6],
  [2.6, 0],
];

/** Breaks a text into at most `n` lines so that the longest line is as short as possible. */
export function breakLines(text: string, n: number): string[] {
  const words = text.split(' ');
  if (n <= 1 || words.length === 1) return [text];
  const longest = (l: string[]) => Math.max(...l.map((s) => s.length));
  let best = [text];
  for (let i = 1; i < words.length; i++) {
    const lines = [words.slice(0, i).join(' '), ...breakLines(words.slice(i).join(' '), n - 1)];
    if (longest(lines) < longest(best)) best = lines;
  }
  return best;
}

export function boxOf(l: Label, along = 0, across = 0): Box {
  const x = l.dx + l.sign * (along + l.w / 2);
  const y = l.dy + across;
  const cos = Math.cos(l.angle);
  const sin = Math.sin(l.angle);
  return { cx: l.x + x * cos - y * sin, cy: l.y + x * sin + y * cos, hw: l.w / 2, hh: l.h / 2, angle: l.angle };
}

export function corners(b: Box): [number, number][] {
  const cos = Math.cos(b.angle);
  const sin = Math.sin(b.angle);
  return [
    [1, 1],
    [1, -1],
    [-1, -1],
    [-1, 1],
  ].map(([i, j]) => [b.cx + i * b.hw * cos - j * b.hh * sin, b.cy + i * b.hw * sin + j * b.hh * cos]);
}

/** Separating axis test for two rotated boxes, with `pad` kept free between them. */
export function overlap(a: Box, b: Box, pad = 0): boolean {
  const dx = b.cx - a.cx;
  const dy = b.cy - a.cy;
  for (const angle of [a.angle, a.angle + Math.PI / 2, b.angle, b.angle + Math.PI / 2]) {
    const ux = Math.cos(angle);
    const uy = Math.sin(angle);
    const reach = (o: Box) =>
      o.hw * Math.abs(ux * Math.cos(o.angle) + uy * Math.sin(o.angle)) +
      o.hh * Math.abs(uy * Math.cos(o.angle) - ux * Math.sin(o.angle));
    if (Math.abs(dx * ux + dy * uy) >= reach(a) + reach(b) + pad) return false;
  }
  return true;
}

/** The part of the drawing that can be seen: [left, top, right, bottom]. */
export type Area = [number, number, number, number];
export const inside = (b: Box, [x0, y0, x1, y1]: Area): boolean =>
  corners(b).every(([x, y]) => x >= x0 && x <= x1 && y >= y0 && y <= y1);

/** For every label the shift [along, across] that keeps it clear of the others and inside `area`, or null when there is no room. */
export function placeLabels(labels: Label[], pad = 0, area?: Area): Map<string, [number, number] | null> {
  // the first name takes the first place; when some are left without room, another order may seat more of them
  const orders = [
    () => labels,
    () => [...labels].reverse(),
    () => [...labels].sort((a, b) => a.w * a.h - b.w * b.h),
    () => [...labels].sort((a, b) => b.w * b.h - a.w * a.h),
  ];
  let best = new Map<string, [number, number] | null>();
  let most = -1;
  for (const order of orders) {
    const placed = placeInOrder(order(), pad, area);
    const n = [...placed.values()].filter(Boolean).length;
    if (n > most) [best, most] = [placed, n];
    if (most === labels.length) break;
  }
  return best;
}

function placeInOrder(labels: Label[], pad: number, area?: Area): Map<string, [number, number] | null> {
  const out = new Map<string, [number, number] | null>();
  const done: Box[] = [];
  for (const l of labels) {
    out.set(l.id, null);
    for (const [along, across] of TRIES) {
      const box = boxOf(l, along * l.line, across * l.line);
      if (area && !inside(box, area)) continue;
      if (done.some((b) => overlap(b, box, pad))) continue;
      done.push(box);
      out.set(l.id, [along * l.line, across * l.line]);
      break;
    }
  }
  return out;
}
