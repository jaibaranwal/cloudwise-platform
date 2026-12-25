import React from "react";

interface LogoProps {
  compact?: boolean;
  tone?: "light" | "dark";
}

export function CloudWiseLogo({ compact = false, tone = "light" }: LogoProps) {
  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <svg
        width="30"
        height="30"
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect width="32" height="32" rx="9" fill="#6D4AFF" />
        <path
          d="M9.5 20.5C7.84 20.5 6.5 19.16 6.5 17.5C6.5 15.98 7.63 14.72 9.1 14.53C9.61 11.95 11.88 10 14.6 10C17.28 10 19.52 11.88 20.08 14.39C20.22 14.36 20.36 14.35 20.5 14.35C22.43 14.35 24 15.92 24 17.85C24 19.78 22.43 21.35 20.5 21.35"
          stroke="white"
          strokeWidth="2.1"
          strokeLinecap="round"
        />
        <path
          d="M12.5 21.5L15.6 16.5L18.2 19.5L22.5 13.5"
          stroke="#4CE8CE"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      {!compact && (
        <div className="leading-none">
          <div
            className={`text-[15px] font-semibold tracking-tight ${
              tone === "light" ? "text-white" : "text-[var(--cw-ink)]"
            }`}
          >
            Cloud<span className="text-[#8E75FF]">Wise</span>
          </div>
          <div
            className={`text-[10px] tracking-wide uppercase mt-0.5 ${
              tone === "light" ? "text-[#9A91B8]" : "text-[var(--cw-ink-muted)]"
            }`}
          >
            Aurora
          </div>
        </div>
      )}
    </div>
  );
}
