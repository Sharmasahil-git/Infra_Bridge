"use client";

import { useState, useEffect } from "react";
import { Menu, X } from "lucide-react";
import DarkModeToggle from "./DarkModeToggle";

const NAV_ITEMS = [
  { label: "Problem", href: "#problem" },
  { label: "Solution", href: "#solution" },
  { label: "Features", href: "#features" },
  { label: "Target Users", href: "#target-users" },
];

export default function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      role="banner"
      className={`
        sticky top-0 z-50 w-full
        bg-[var(--ib-nav-bg)]
        backdrop-blur-md
        border-b border-[var(--ib-nav-border)]
        transition-all duration-300
        ${scrolled ? "shadow-[0_2px_16px_rgba(15,32,64,0.10)] dark:shadow-[0_2px_16px_rgba(0,0,0,0.35)]" : ""}
      `}
    >
      {/* Full-width inner row — edge-to-edge with symmetric padding only */}
      <div className="w-full px-6 xl:px-10">
        <div className="relative flex items-center justify-between h-[64px]">

          {/* ── Logo ── */}
          <a
            href="/"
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

          {/* ── Center Nav — desktop ── */}
          <nav aria-label="Primary navigation" className="hidden md:flex absolute left-1/2 -translate-x-1/2 items-center gap-1">
            {NAV_ITEMS.map(({ label, href }) => (
              <a
                key={href}
                href={href}
                className="
                  px-5 py-2 rounded-full
                  text-[0.875rem] font-medium tracking-[0.01em]
                  text-[var(--ib-ink-muted)] dark:text-[var(--ib-ink-subtle)]
                  hover:text-[var(--ib-navy)] dark:hover:text-[var(--ib-ink)]
                  hover:bg-[var(--ib-teal-light)] dark:hover:bg-white/[0.06]
                  transition-all duration-200
                  focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ib-teal)]
                  whitespace-nowrap
                "
              >
                {label}
              </a>
            ))}
          </nav>

          {/* ── Right controls ── */}
          <div className="hidden md:flex items-center gap-3 flex-shrink-0">
            <a
              href="/workspace"
              id="nav-login"
              className="
                text-[0.85rem] font-medium px-2
                text-[var(--ib-ink-muted)] dark:text-[var(--ib-ink-subtle)]
                hover:text-[var(--ib-navy)] dark:hover:text-white
                transition-colors duration-150
                focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ib-teal)] rounded
              "
            >
              Log in
            </a>

            <DarkModeToggle />

            <a
              href="/workspace"
              id="nav-start-trial"
              className="
                inline-flex items-center gap-1.5
                px-5 py-2.5
                text-[0.85rem] font-semibold text-white
                bg-[var(--ib-accent)] hover:bg-[var(--ib-accent-hover)]
                rounded-full
                shadow-[var(--ib-shadow-btn)]
                hover:shadow-[0_6px_20px_rgba(240,122,32,0.38)]
                transition-all duration-200
                focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ib-accent)] focus-visible:ring-offset-2
                whitespace-nowrap
              "
            >
              Start Free Trial
              <span aria-hidden="true">→</span>
            </a>
          </div>

          {/* ── Hamburger — mobile ── */}
          <div className="flex md:hidden items-center gap-2">
            <DarkModeToggle />
            <button
              id="mobile-menu-toggle"
              aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
              aria-expanded={menuOpen}
              aria-controls="mobile-nav"
              onClick={() => setMenuOpen((o) => !o)}
              className="
                flex items-center justify-center w-9 h-9 rounded-full
                text-[var(--ib-ink-muted)] dark:text-[var(--ib-ink-subtle)]
                hover:bg-[var(--ib-teal-light)] dark:hover:bg-white/10
                transition-colors duration-150
              "
            >
              {menuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>
      </div>

      {/* ── Mobile Dropdown ── */}
      <div
        id="mobile-nav"
        role="navigation"
        aria-label="Mobile navigation"
        className={`
          md:hidden overflow-hidden
          transition-all duration-300 ease-out
          ${menuOpen ? "max-h-80 opacity-100" : "max-h-0 opacity-0"}
        `}
      >
        <div className="mx-4 mb-4 rounded-2xl bg-[var(--ib-surface-card)] dark:bg-[var(--ib-surface-panel)] border border-[var(--ib-nav-border)] shadow-lg overflow-hidden">
          <nav className="flex flex-col p-2 gap-0.5">
            {NAV_ITEMS.map(({ label, href }) => (
              <a
                key={href}
                href={href}
                onClick={() => setMenuOpen(false)}
                className="px-4 py-2.5 rounded-xl text-sm font-medium text-[var(--ib-ink-muted)] dark:text-[var(--ib-ink)] hover:bg-[var(--ib-teal-light)] dark:hover:bg-white/[0.05] hover:text-[var(--ib-navy)] transition-colors duration-150"
              >
                {label}
              </a>
            ))}
          </nav>
          <div className="px-4 pb-4 pt-2 flex flex-col gap-2.5 border-t border-[var(--ib-nav-border)]">
            <a href="/workspace" onClick={() => setMenuOpen(false)}
              className="text-center py-2 rounded-xl text-sm font-medium text-[var(--ib-ink-muted)] dark:text-[var(--ib-ink-subtle)] hover:bg-[var(--ib-teal-light)] dark:hover:bg-white/[0.05] transition-colors">
              Log in
            </a>
            <a href="/workspace" onClick={() => setMenuOpen(false)} id="mobile-start-trial"
              className="text-center py-2.5 rounded-full text-sm font-semibold text-white bg-[var(--ib-accent)] hover:bg-[var(--ib-accent-hover)] transition-colors shadow-sm">
              Start Free Trial
            </a>
          </div>
        </div>
      </div>
    </header>
  );
}
