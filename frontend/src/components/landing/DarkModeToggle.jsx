"use client";

import { useTheme } from "next-themes";
import { useEffect, useState } from "react";
import { Sun, Moon } from "lucide-react";

/**
 * DarkModeToggle
 * - Light mode active → shows Moon icon (click to go dark)
 * - Dark mode active  → shows Sun icon (click to go light)
 * Single icon only, no dual-pill.
 */
export default function DarkModeToggle() {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  // Render placeholder before mount to prevent hydration mismatch
  if (!mounted) return <div className="w-9 h-9" />;

  const isDark = theme === "dark";

  return (
    <button
      id="dark-mode-toggle"
      aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
      onClick={() => setTheme(isDark ? "light" : "dark")}
      className="
        flex items-center justify-center
        w-9 h-9 rounded-full
        bg-[rgba(0,0,0,0.05)] dark:bg-[rgba(255,255,255,0.08)]
        text-[#666] dark:text-[#aaa]
        hover:bg-[rgba(0,0,0,0.09)] dark:hover:bg-[rgba(255,255,255,0.14)]
        hover:text-[#111] dark:hover:text-white
        transition-colors duration-150
        focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7B61FF]
      "
    >
      {isDark
        ? <Moon size={16} strokeWidth={2} aria-hidden="true" />
        : <Sun  size={16} strokeWidth={2} aria-hidden="true" />
      }
    </button>
  );
}
