import React from "react";
import { COMPANY_NAME } from "@/lib/config";

export function BrandLogo({ compact = false }: { compact?: boolean }) {
  return (
    <span className="inline-flex min-w-0 items-center gap-2 sm:gap-2.5">
      <svg
        width={compact ? 32 : 40}
        height={compact ? 32 : 40}
        viewBox="0 0 48 48"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="h-8 w-8 shrink-0 sm:h-10 sm:w-10"
      >
        <rect width="48" height="48" rx="12" fill="#1256A4" />
        <rect x="3" y="3" width="42" height="42" rx="9" stroke="#FFDC43" strokeWidth="2.5" />
        {/* Stylized home roof + electrical spark emblem */}
        <path
          d="M11 22.5L24 12L37 22.5"
          stroke="#E1F4FF"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M25.5 19L19.5 28H24.5L22.5 36L29.5 26H24.5L25.5 19Z"
          fill="#FFDC43"
        />
      </svg>
      <span className="flex min-w-0 flex-col leading-tight">
        <span className="text-[11px] font-extrabold tracking-tight text-[#0B3D7A] sm:text-sm md:text-base">
          {COMPANY_NAME}
        </span>
        {!compact && (
          <span className="hidden text-[11px] font-semibold text-[#1256A4] sm:block">
            Ramdurg, Karnataka 591123
          </span>
        )}
      </span>
    </span>
  );
}
