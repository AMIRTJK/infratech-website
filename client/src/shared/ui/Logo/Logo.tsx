import type { CSSProperties, FC } from "react";
import { cn } from "@shared/lib/cn";
import { LOGO_PATH, LOGO_VIEW_BOX } from "./model";

export interface ILogoProps {
  /** Доп. классы (размер и цвет задаём здесь). */
  className?: string;
  style?: CSSProperties;
}

/**
 * Логотип системы — «INFRATECH».
 *
 * Векторный знак, встроенный инлайном: заливка currentColor
 * наследует цвет текста (светлая/тёмная тема).
 * Отдельный файл того же знака — public/images/infratech-logo.svg.
 */
export const Logo: FC<ILogoProps> = ({ className, style }) => (
  <svg
    role="img"
    aria-label="INFRATECH"
    viewBox={LOGO_VIEW_BOX}
    fill="currentColor"
    className={cn("inline-block shrink-0 select-none h-[0.72em] w-auto", className)}
    style={style}
  >
    <path d={LOGO_PATH} />
  </svg>
);
