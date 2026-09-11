"use client";

import { useState, useEffect } from "react";
import { User, Settings, Shield, Palette, LogOut, ChevronDown, Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";

export default function WorkspaceNavbar() {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  return (
    <header className="w-full h-16 bg-white dark:bg-[#1A1A1A] border-b border-[var(--ib-navy)]/10 dark:border-white/10 flex items-center justify-between px-6 z-50 relative">
      {/* ── Left: Logo ── */}
      <a
        href="/workspace"
        aria-label="InfraBridge home"
        className="flex-shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ib-accent)] rounded-md"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/logo.png"
          alt="InfraBridge"
          className="h-8 sm:h-10 w-auto object-contain"
        />
      </a>

      {/* ── Right: User Avatar & Dropdown ── */}
      <div className="relative">
        <button
          onClick={() => setDropdownOpen(!dropdownOpen)}
          className="flex items-center gap-2 p-1 rounded-full hover:bg-[var(--ib-navy)]/5 dark:hover:bg-white/5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ib-accent)]"
          aria-expanded={dropdownOpen}
          aria-haspopup="true"
        >
          <div className="w-9 h-9 rounded-full bg-[var(--ib-teal-light)] dark:bg-[var(--ib-navy)] border border-[var(--ib-teal)]/20 flex items-center justify-center text-[var(--ib-teal)]">
            <User size={18} />
          </div>
          <ChevronDown size={14} className="text-[var(--ib-ink-muted)] dark:text-[var(--ib-ink-subtle)] mr-1" />
        </button>

        {/* ── Dropdown Menu ── */}
        {dropdownOpen && (
          <div className="absolute right-0 mt-2 w-56 bg-white dark:bg-[#1A1A1A] rounded-xl shadow-lg border border-[var(--ib-navy)]/10 dark:border-white/10 py-2 z-50 animate-in fade-in slide-in-from-top-2 duration-200">
            <div className="px-4 py-2 border-b border-[var(--ib-navy)]/5 dark:border-white/5 mb-2">
              <p className="text-sm font-semibold text-[var(--ib-ink)] dark:text-white">John Doe</p>
              <p className="text-xs text-[var(--ib-ink-muted)] dark:text-[var(--ib-ink-subtle)] truncate">john@infrabridge.com</p>
            </div>
            
            <a href="#account" className="flex items-center gap-3 px-4 py-2 text-sm text-[var(--ib-ink-muted)] dark:text-[var(--ib-ink-subtle)] hover:bg-[var(--ib-teal-light)] dark:hover:bg-white/5 hover:text-[var(--ib-navy)] dark:hover:text-white transition-colors">
              <User size={16} />
              Account
            </a>
            <a href="#profile" className="flex items-center gap-3 px-4 py-2 text-sm text-[var(--ib-ink-muted)] dark:text-[var(--ib-ink-subtle)] hover:bg-[var(--ib-teal-light)] dark:hover:bg-white/5 hover:text-[var(--ib-navy)] dark:hover:text-white transition-colors">
              <Settings size={16} />
              Profile
            </a>
            <a href="#access" className="flex items-center gap-3 px-4 py-2 text-sm text-[var(--ib-ink-muted)] dark:text-[var(--ib-ink-subtle)] hover:bg-[var(--ib-teal-light)] dark:hover:bg-white/5 hover:text-[var(--ib-navy)] dark:hover:text-white transition-colors">
              <Shield size={16} />
              Access Level
            </a>
            <button 
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
              className="w-full flex items-center justify-between px-4 py-2 text-sm text-[var(--ib-ink-muted)] dark:text-[var(--ib-ink-subtle)] hover:bg-[var(--ib-teal-light)] dark:hover:bg-white/5 hover:text-[var(--ib-navy)] dark:hover:text-white transition-colors"
            >
              <div className="flex items-center gap-3">
                {mounted && theme === "dark" ? <Moon size={16} /> : <Sun size={16} />}
                Theme: {mounted && theme === "dark" ? "Dark" : "Light"}
              </div>
            </button>
            <div className="h-px bg-[var(--ib-navy)]/10 dark:bg-white/10 my-2" />
            <a href="#settings" className="flex items-center gap-3 px-4 py-2 text-sm text-[var(--ib-ink-muted)] dark:text-[var(--ib-ink-subtle)] hover:bg-[var(--ib-teal-light)] dark:hover:bg-white/5 hover:text-[var(--ib-navy)] dark:hover:text-white transition-colors">
              <Settings size={16} />
              Settings
            </a>
            <a href="/" className="flex items-center gap-3 px-4 py-2 text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors mt-1">
              <LogOut size={16} />
              Log out
            </a>
          </div>
        )}
      </div>
    </header>
  );
}
