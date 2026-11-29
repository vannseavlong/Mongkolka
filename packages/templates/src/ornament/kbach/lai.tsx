"use client";

import { useId } from "react";
import { goldStops } from "../../chrome/gold";
import type { MotifProps } from "./motifs";

/**
 * Carved-foil kbach corner: solid leaves with cut lines, spiral curls and a ringed rosette. Original shapes; floral
 * only. `fill` paints the foil, `cut` is the ground showing through.
 */
export interface LaiPaint {
  fill: string;
  cut: string;
}

/** A saw-edged leaf standing on (0, 0), 42 high. */
const LEAF =
  "M0 0C-5-1-11-5-11-12L-7-11C-10-15-11-20-10-24L-6-21C-8-26-6-31-4-33L-3-30C-3-35-1-39 0-43C1-39 3-35 3-30L4-33C6-31 8-26 6-21L10-24C11-20 10-15 7-11L11-12C11-5 5-1 0 0Z";
/** A thick spiral curl leaving (0, 0) up and to the right. */
const CURL =
  "M0 0C13 0 25-8 25-20C25-29 19-34 12-33C5-32 2-26 4-21C6-16 13-15 15-20C16-23 13-26 11-24C12-22 11-20 9-21C7-22 7-27 11-28C16-30 20-26 19-20C18-11 10-7-1-7Z";

function Leaf({ paint, transform }: { paint: LaiPaint; transform?: string }) {
  return (
    <g transform={transform}>
      <path d={LEAF} fill={paint.fill} />
      <path d="M0-3C-1-12 1-22 0-33M0-10L-6-16M0-10L6-16M0-19L-5-25M0-19L5-25" fill="none" stroke={paint.cut} strokeWidth="1.1" strokeLinecap="round" />
    </g>
  );
}

function Curl({ paint, transform }: { paint: LaiPaint; transform?: string }) {
  return (
    <g transform={transform}>
      <path d={CURL} fill={paint.fill} />
      <path d="M3-3C12-4 21-10 22-19" fill="none" stroke={paint.cut} strokeWidth="1" strokeLinecap="round" />
    </g>
  );
}

const PETAL = "M0-4C-5-6-7-12-4-15C-2-15-1-17 0-19C1-17 2-15 4-15C7-12 5-6 0-4Z";

/** Eight pointed petals round a ringed centre; radius 19. */
function Rosette({ paint, transform }: { paint: LaiPaint; transform?: string }) {
  return (
    <g transform={transform}>
      {[0, 45, 90, 135, 180, 225, 270, 315].map((turn) => (
        <g key={turn} transform={`rotate(${turn})`}>
          <path d={PETAL} fill={paint.fill} />
          <path d="M0-7V-13" stroke={paint.cut} strokeWidth="1" strokeLinecap="round" />
        </g>
      ))}
      <circle r="6" fill={paint.fill} />
      <circle r="3.6" fill="none" stroke={paint.cut} strokeWidth="1.2" />
    </g>
  );
}

/** Top-left corner: a rosette with curls and leaves along both edges, ending in a hook. */
function LaiCorner({ paint }: { paint: LaiPaint }) {
  const arm = (
    <g>
      <Leaf paint={paint} transform="translate(34 24) rotate(90) scale(.95)" />
      <Curl paint={paint} transform="translate(44 26) rotate(8) scale(.85)" />
      <Curl paint={paint} transform="translate(58 22) scale(.7 -.7)" />
      <Leaf paint={paint} transform="translate(72 19) rotate(97) scale(.82)" />
      <Curl paint={paint} transform="translate(86 20) rotate(6) scale(.55)" />
      <Leaf paint={paint} transform="translate(104 15) rotate(92) scale(.62)" />
      <Curl paint={paint} transform="translate(122 17) scale(.4)" />
      <path d="M22 5H138C146 5 150 8 150 12C150 16 143 16 143 12C143 10 141 9 137 9H22Z" fill={paint.fill} />
    </g>
  );
  return (
    <g>
      {arm}
      <g transform="matrix(0 1 1 0 0 0)">{arm}</g>
      <Leaf paint={paint} transform="translate(32 32) rotate(135)" />
      <Rosette paint={paint} transform="translate(24 24) scale(1.2)" />
    </g>
  );
}

/** The corner as a page ornament (top-left as drawn; rotate it for the others), in a gradient of `color`. */
export function LaiPageCorner({ color, cut, className, style }: MotifProps & { cut: string }) {
  const id = `lai${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const { hi, mid, lo } = goldStops(color);
  return (
    <svg aria-hidden focusable="false" className={className} style={style} viewBox="2 2 152 152">
      <defs>
        <linearGradient id={id} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="160" y2="160">
          <stop offset="0" stopColor={hi} />
          <stop offset="0.5" stopColor={mid} />
          <stop offset="1" stopColor={lo} />
        </linearGradient>
      </defs>
      <LaiCorner paint={{ fill: `url(#${id})`, cut }} />
    </svg>
  );
}
