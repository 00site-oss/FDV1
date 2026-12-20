"use client";

import React, { useCallback, useEffect, useRef } from "react";
import { CANVAS_H, CANVAS_W, MAX_POINTS, type Drawing } from "@/lib/drawing";

type Props = {
  value: Drawing;
  onChange?: (d: Drawing) => void; // omit for a read-only preview
  className?: string;
};

const LINE = 8; // stroke width in drawing units

/** Freehand drawing box (mouse, pen or finger). Stores lines in 1000×750 drawing units. */
export default function DrawPad({ value, onChange, className = "" }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const drawing = useRef<Drawing>(value);
  const active = useRef(false);
  drawing.current = value;

  const paint = useCallback(() => {
    const c = canvas.current;
    if (!c) return;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    const ratio = c.width / CANVAS_W;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.strokeStyle = "#111111";
    ctx.fillStyle = "#111111";
    ctx.lineWidth = LINE;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    for (const s of drawing.current) {
      if (!s.length) continue;
      if (s.length === 1) {
        ctx.beginPath();
        ctx.arc(s[0][0], s[0][1], LINE / 2, 0, Math.PI * 2);
        ctx.fill();
        continue;
      }
      ctx.beginPath();
      ctx.moveTo(s[0][0], s[0][1]);
      for (let i = 1; i < s.length; i++) ctx.lineTo(s[i][0], s[i][1]);
      ctx.stroke();
    }
  }, []);

  // keep the bitmap sharp at the displayed size
  useEffect(() => {
    const c = canvas.current;
    if (!c) return;
    const fit = () => {
      const w = c.clientWidth * (window.devicePixelRatio || 1);
      c.width = Math.round(w);
      c.height = Math.round((w * CANVAS_H) / CANVAS_W);
      paint();
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(c);
    return () => ro.disconnect();
  }, [paint]);

  useEffect(paint, [value, paint]);

  const toPoint = (e: React.PointerEvent): [number, number] => {
    const r = canvas.current!.getBoundingClientRect();
    const x = Math.round(((e.clientX - r.left) / r.width) * CANVAS_W);
    const y = Math.round(((e.clientY - r.top) / r.height) * CANVAS_H);
    return [Math.min(CANVAS_W, Math.max(0, x)), Math.min(CANVAS_H, Math.max(0, y))];
  };
  const total = () => drawing.current.reduce((n, s) => n + s.length, 0);

  const down = (e: React.PointerEvent) => {
    if (!onChange || total() >= MAX_POINTS) return;
    e.preventDefault();
    canvas.current!.setPointerCapture(e.pointerId);
    active.current = true;
    onChange([...drawing.current, [toPoint(e)]]);
  };
  const move = (e: React.PointerEvent) => {
    if (!onChange || !active.current || total() >= MAX_POINTS) return;
    const d = drawing.current;
    const last = d[d.length - 1];
    const p = toPoint(e);
    const q = last[last.length - 1];
    if (Math.hypot(p[0] - q[0], p[1] - q[1]) < 4) return; // skip tiny moves
    onChange([...d.slice(0, -1), [...last, p]]);
  };
  const up = () => {
    active.current = false;
  };

  return (
    <div className={className}>
      <canvas
        ref={canvas}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        className={`block w-full rounded-xl border border-black/10 bg-white ${onChange ? "cursor-crosshair touch-none" : ""}`}
        style={{ aspectRatio: `${CANVAS_W} / ${CANVAS_H}` }}
        aria-label={onChange ? "Drawing box" : "Drawing"}
      />
      {onChange && (
        <div className="mt-2 flex gap-2">
          <button
            type="button"
            disabled={!value.length}
            onClick={() => onChange(value.slice(0, -1))}
            className="rounded-lg border border-gray-200 px-3 py-1.5 text-xs text-gray-600 disabled:opacity-40"
          >
            Undo
          </button>
          <button
            type="button"
            disabled={!value.length}
            onClick={() => onChange([])}
            className="rounded-lg border border-gray-200 px-3 py-1.5 text-xs text-gray-600 disabled:opacity-40"
          >
            Clear
          </button>
        </div>
      )}
    </div>
  );
}
