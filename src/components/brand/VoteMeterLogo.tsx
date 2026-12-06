import React from "react";
import { cn } from "@/lib/utils";

interface VoteMeterLogoProps {
  variant?: "dark" | "light";
  showTagline?: boolean;
  className?: string;
}

export function VoteMeterLogo({
  variant = "dark",
  showTagline = false,
  className,
}: VoteMeterLogoProps) {
  const isLight = variant === "light";

  return (
    <div className={cn("inline-flex items-center gap-3 select-none", className)}>
      <div className="relative flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#0B1B3B] via-[#132F6B] to-[#2563EB] shadow-md shadow-blue-900/20 ring-1 ring-white/15">
        <svg
          viewBox="0 0 40 40"
          className="h-8 w-8"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          {/* Meter gauge arc */}
          <path
            d="M7 24.5A13 13 0 0 1 13.5 13.2"
            stroke="#F97316"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <path
            d="M15.8 12.1A13 13 0 0 1 24.2 12.1"
            stroke="#60A5FA"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <path
            d="M26.5 13.2A13 13 0 0 1 33 24.5"
            stroke="#10B981"
            strokeWidth="3"
            strokeLinecap="round"
          />
          {/* Voting checkmark inside gauge */}
          <path
            d="M14.5 23.5L18.5 27.5L26.5 18.5"
            stroke="#FFFFFF"
            strokeWidth="3.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>
      <div className="flex flex-col leading-none">
        <div className="flex items-baseline gap-1">
          <span
            className={cn(
              "text-lg font-extrabold tracking-tight",
              isLight ? "text-white" : "text-[#0B1B3B]"
            )}
          >
            VOTE
          </span>
          <span className="text-lg font-extrabold tracking-tight text-blue-600">
            METER
          </span>
          <span className="ml-1 rounded-full bg-orange-500/15 px-1.5 py-0.5 text-[10px] font-bold text-orange-600">
            HP 2027
          </span>
        </div>
        {showTagline && (
          <span
            className={cn(
              "mt-0.5 text-[11px] font-medium",
              isLight ? "text-blue-200" : "text-slate-500"
            )}
          >
            जनता का मूड, जनता की आवाज़!
          </span>
        )}
      </div>
    </div>
  );
}
