"use client";

import React, { useMemo, useState, useEffect } from "react";
import type { TTheme } from "@shared/types";
import { generateQrMatrix } from "../lib/qrMatrix";
import { cn } from "@shared/lib/cn";

/** «Тихая зона» вокруг QR-кода (в модулях) для уверенного сканирования камерой. */
const QR_QUIET_ZONE = 2;
const FINDER_SIZE = 7;

const isFinderCell = (r: number, c: number, size: number): boolean =>
  (r < FINDER_SIZE && c < FINDER_SIZE) ||
  (r < FINDER_SIZE && c >= size - FINDER_SIZE) ||
  (r >= size - FINDER_SIZE && c < FINDER_SIZE);

const roundedSquarePath = (x: number, y: number): string => {
  const pad = 0.04;
  const s = 1 - pad * 2;
  const r = 0.24;
  const straight = +(s - r * 2).toFixed(3);
  const x0 = +(x + pad + r).toFixed(3);
  const y0 = +(y + pad).toFixed(3);
  return `M${x0} ${y0}h${straight}a${r} ${r} 0 0 1 ${r} ${r}v${straight}a${r} ${r} 0 0 1 -${r} ${r}h-${straight}a${r} ${r} 0 0 1 -${r} -${r}v-${straight}a${r} ${r} 0 0 1 ${r} -${r}z`;
};

export interface IQrCodeBlockProps {
  label: string;
  theme?: TTheme;
  onOpenContact: () => void;
  className?: string;
}

export const QrCodeBlock: React.FC<IQrCodeBlockProps> = ({
  label,
  theme = "light",
  onOpenContact,
  className,
}) => {
  const [currentUrl, setCurrentUrl] = useState<string>("?openContact=true");
  const isDark = theme === "dark";

  useEffect(() => {
    if (typeof window !== "undefined") {
      setCurrentUrl(
        `${window.location.origin}${window.location.pathname}?openContact=true`
      );
    }
  }, []);

  const { viewBoxSize, dataPath, finderOrigins } = useMemo(() => {
    const matrix = generateQrMatrix(currentUrl);
    const size = matrix.length;
    const segments: string[] = [];

    for (let r = 0; r < size; r++) {
      const row = matrix[r];
      if (!row) continue;
      for (let c = 0; c < size; c++) {
        if (row[c] && !isFinderCell(r, c, size)) {
          segments.push(roundedSquarePath(c + QR_QUIET_ZONE, r + QR_QUIET_ZONE));
        }
      }
    }

    const origins: ReadonlyArray<readonly [number, number]> = [
      [QR_QUIET_ZONE, QR_QUIET_ZONE],
      [size - FINDER_SIZE + QR_QUIET_ZONE, QR_QUIET_ZONE],
      [QR_QUIET_ZONE, size - FINDER_SIZE + QR_QUIET_ZONE],
    ];

    return {
      viewBoxSize: size + QR_QUIET_ZONE * 2,
      dataPath: segments.join(""),
      finderOrigins: origins,
    };
  }, [currentUrl]);

  const qrFg = "#111111";

  return (
    <div
      onClick={onOpenContact}
      role="button"
      tabIndex={0}
      aria-label={label}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onOpenContact();
        }
      }}
      className={cn(
        "group relative flex flex-col items-center gap-2 p-2.5 rounded-2xl border transition-colors duration-500 cursor-pointer select-none focus:outline-none",
        isDark
          ? "border-white/10 bg-[#141414] hover:border-[#D4AF37]/45 hover:shadow-[0_0_24px_rgba(212,175,55,0.14)]"
          : "border-black/10 bg-white shadow-[0_4px_20px_rgba(0,0,0,0.04)] hover:border-black/25 hover:shadow-[0_6px_24px_rgba(0,0,0,0.08)]",
        className
      )}
    >
      <div
        className={cn(
          "w-[144px] h-[144px] sm:w-[164px] sm:h-[164px] rounded-xl overflow-hidden transition-colors duration-500",
          isDark ? "bg-[#F3EFE6]" : "bg-white"
        )}
      >
        <svg
          viewBox={`0 0 ${viewBoxSize} ${viewBoxSize}`}
          shapeRendering="geometricPrecision"
          className="w-full h-full block"
        >
          <path d={dataPath} fill={qrFg} />
          {finderOrigins.map(([x, y]) => (
            <g key={`${x}-${y}`}>
              <rect
                x={x + 0.5}
                y={y + 0.5}
                width={6}
                height={6}
                rx={1.4}
                fill="none"
                stroke={qrFg}
                strokeWidth={1}
              />
              <rect
                x={x + 2}
                y={y + 2}
                width={3}
                height={3}
                rx={0.75}
                fill={qrFg}
              />
            </g>
          ))}
        </svg>
      </div>

      <span
        className={cn(
          "text-[8.5px] font-brand uppercase tracking-[0.14em] transition-colors duration-500 text-center leading-none pb-0.5",
          isDark
            ? "text-neutral-400 group-hover:text-[#D4AF37]"
            : "text-black/50 group-hover:text-black"
        )}
      >
        {label}
      </span>
    </div>
  );
};
