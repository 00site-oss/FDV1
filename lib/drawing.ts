/**
 * Write & draw tasks: drawings, validation and similarity scoring.
 * Pure functions, shared by the server (scoring) and the browser (drawing pad).
 */

/** Drawing canvas size in logical units (the pad scales this to the screen). */
export const CANVAS_W = 1000;
export const CANVAS_H = 750;
export const MAX_STROKES = 300;
export const MAX_POINTS = 20000;
export const TEXT_LIMIT = 2000;

export type Point = [number, number];
export type Stroke = Point[];
export type Drawing = Stroke[];

/** Returns a clean drawing or throws a message for the user. */
export function parseDrawing(raw: unknown): Drawing {
  if (raw === null || raw === undefined) return [];
  if (!Array.isArray(raw)) throw new Error("The drawing is not valid.");
  if (raw.length > MAX_STROKES) throw new Error(`The drawing has too many lines (max ${MAX_STROKES}).`);
  let total = 0;
  const out: Drawing = [];
  for (const s of raw) {
    if (!Array.isArray(s) || s.length === 0) continue;
    const stroke: Stroke = [];
    for (const p of s) {
      if (!Array.isArray(p) || p.length !== 2) throw new Error("The drawing is not valid.");
      const x = Math.round(Number(p[0])), y = Math.round(Number(p[1]));
      if (!Number.isFinite(x) || !Number.isFinite(y)) throw new Error("The drawing is not valid.");
      stroke.push([Math.min(CANVAS_W, Math.max(0, x)), Math.min(CANVAS_H, Math.max(0, y))]);
    }
    total += stroke.length;
    if (total > MAX_POINTS) throw new Error("The drawing is too detailed. Try fewer or shorter lines.");
    out.push(stroke);
  }
  return out;
}

export const isBlank = (d: Drawing) => d.every((s) => s.length === 0);

// ---------------- text ----------------

const normText = (s: string) => s.trim().toLowerCase().replace(/\s+/g, " ");

/** 1 − (edit distance / longer length), on lower-cased text with spaces collapsed. */
export function textSimilarity(a: string, b: string): number {
  const x = normText(a), y = normText(b);
  if (!x.length && !y.length) return 1;
  if (!x.length || !y.length) return 0;
  let prev = new Uint32Array(y.length + 1), cur = new Uint32Array(y.length + 1);
  for (let j = 0; j <= y.length; j++) prev[j] = j;
  for (let i = 1; i <= x.length; i++) {
    cur[0] = i;
    const xc = x.charCodeAt(i - 1);
    for (let j = 1; j <= y.length; j++) {
      const cost = xc === y.charCodeAt(j - 1) ? 0 : 1;
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
    }
    [prev, cur] = [cur, prev];
  }
  return 1 - prev[y.length] / Math.max(x.length, y.length);
}

// ---------------- drawing ----------------

const GRID = 64;
const TOLERANCES = [2, 4, 6]; // in grid cells (≈3%, 6%, 9% of the drawing's size)

/**
 * Rasterises a drawing onto a GRID×GRID board after fitting it to its own bounding box,
 * so the same shape matches wherever it was drawn and at whatever size (aspect ratio kept).
 */
function rasterize(d: Drawing): Uint8Array {
  const g = new Uint8Array(GRID * GRID);
  const pts = d.flat();
  if (!pts.length) return g;
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const [x, y] of pts) {
    minX = Math.min(minX, x); maxX = Math.max(maxX, x);
    minY = Math.min(minY, y); maxY = Math.max(maxY, y);
  }
  const size = Math.max(maxX - minX, maxY - minY) || 1;
  const scale = (GRID - 1) / size;
  const offX = (GRID - 1 - (maxX - minX) * scale) / 2;
  const offY = (GRID - 1 - (maxY - minY) * scale) / 2;
  const tx = (x: number) => (x - minX) * scale + offX;
  const ty = (y: number) => (y - minY) * scale + offY;
  const mark = (x: number, y: number) => {
    const cx = Math.round(x), cy = Math.round(y);
    if (cx >= 0 && cy >= 0 && cx < GRID && cy < GRID) g[cy * GRID + cx] = 1;
  };
  for (const s of d) {
    if (s.length === 1) mark(tx(s[0][0]), ty(s[0][1]));
    for (let i = 1; i < s.length; i++) {
      const x0 = tx(s[i - 1][0]), y0 = ty(s[i - 1][1]), x1 = tx(s[i][0]), y1 = ty(s[i][1]);
      const steps = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 2));
      for (let k = 0; k <= steps; k++) mark(x0 + ((x1 - x0) * k) / steps, y0 + ((y1 - y0) * k) / steps);
    }
  }
  return g;
}

function dilate(g: Uint8Array, r: number): Uint8Array {
  const out = new Uint8Array(g.length);
  for (let y = 0; y < GRID; y++)
    for (let x = 0; x < GRID; x++) {
      if (!g[y * GRID + x]) continue;
      for (let dy = -r; dy <= r; dy++)
        for (let dx = -r; dx <= r; dx++) {
          if (dx * dx + dy * dy > r * r) continue;
          const nx = x + dx, ny = y + dy;
          if (nx >= 0 && ny >= 0 && nx < GRID && ny < GRID) out[ny * GRID + nx] = 1;
        }
    }
  return out;
}

/**
 * Similarity 0–1: F1 of "user's lines near the answer's lines" (precision) and
 * "answer's lines covered by the user's lines" (recall), averaged over three tolerances.
 */
export function drawingSimilarity(answer: Drawing, attempt: Drawing): number {
  const A = rasterize(answer), U = rasterize(attempt);
  const nA = A.reduce((s, v) => s + v, 0), nU = U.reduce((s, v) => s + v, 0);
  if (!nA && !nU) return 1;
  if (!nA || !nU) return 0;
  let sum = 0;
  for (const r of TOLERANCES) {
    const dA = dilate(A, r), dU = dilate(U, r);
    let hitU = 0, hitA = 0;
    for (let i = 0; i < A.length; i++) {
      if (U[i] && dA[i]) hitU++;
      if (A[i] && dU[i]) hitA++;
    }
    const p = hitU / nU, rc = hitA / nA;
    sum += p + rc ? (2 * p * rc) / (p + rc) : 0;
  }
  return sum / TOLERANCES.length;
}

/** Score for one submission: average of the parts the admin set (text and/or drawing). */
export function matchScore(
  answer: { text: string | null; drawing: Drawing | null },
  attempt: { text: string; drawing: Drawing }
) {
  const textPct = answer.text ? textSimilarity(answer.text, attempt.text) : null;
  const drawPct = answer.drawing && !isBlank(answer.drawing) ? drawingSimilarity(answer.drawing, attempt.drawing) : null;
  const parts = [textPct, drawPct].filter((v): v is number => v !== null);
  return { textPct, drawPct, similarity: parts.length ? parts.reduce((s, v) => s + v, 0) / parts.length : 0 };
}
