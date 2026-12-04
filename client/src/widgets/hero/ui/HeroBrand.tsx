import React from "react";
import type { TTheme } from "@shared/types";
import { cn } from "@shared/lib/cn";
import { Logo } from "@shared/ui";

export interface IHeroBrandProps {
  brand: string;
  theme: TTheme;
  className?: string;
}

export const HeroBrand: React.FC<IHeroBrandProps> = ({
  brand,
  theme,
  className,
}) => {
  return (
    <h1
      className={cn(
        "flex items-center justify-center w-full max-w-[300px] sm:max-w-[540px] md:max-w-[720px] lg:max-w-[860px] transition-colors duration-300",
        theme === "dark" ? "text-[#C59B27]" : "text-black",
        className
      )}
    >
      <span className="sr-only">{brand}</span>
      <Logo className="w-full h-auto" />
    </h1>
    /* Прежний золотистый вариант (Syncopate + gold-gradient-text):
    <h1
      className={cn(
        "font-logo font-bold uppercase select-none tracking-[0.06em] xs:tracking-[0.1em] sm:tracking-[0.18em] text-[26px] xs:text-3xl sm:text-5xl md:text-7xl lg:text-[76px] leading-none transition-all duration-300",
        theme === "dark" ? "gold-gradient-text" : "text-black",
        className
      )}
    >
      {brand}
    </h1>
    */
  );
};
