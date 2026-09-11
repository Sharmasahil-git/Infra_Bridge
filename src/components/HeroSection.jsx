"use client";

import { useEffect, useRef } from "react";
import { ArrowRight, UserPlus } from "lucide-react";

/**
 * HeroSection — Navy background with a centered white card containing
 * all text/CTAs in light-mode readable colors. Logo sits above the card
 * on the navy background. Card has soft shadow and rounded corners.
 */
export default function HeroSection() {
  const sectionRef = useRef(null);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    const raf = requestAnimationFrame(() => {
      el.classList.add("is-visible");
    });
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <section
      id="hero"
      ref={sectionRef}
      aria-labelledby="hero-headline"
      className="
        anim-section section-slide
        relative flex flex-col items-center justify-center text-center
        px-4 sm:px-6 lg:px-8
        bg-[var(--ib-surface-page)] dark:bg-[#070D1A]
      "
    >
      <div className="relative z-10 flex flex-col items-center max-w-[1440px] w-full mt-8 sm:mt-12">
        {/* ── Company Logo ── */}
        <div className="flex items-center justify-center mb-8 sm:mb-12">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/logo.png"
            alt="InfraBridge"
            className="h-12 sm:h-16 lg:h-20 w-auto object-contain"
          />
        </div>

        {/* ── Main Headline ── */}
        <h1
          id="hero-headline"
          className="
            font-display
            text-[2.2rem] sm:text-5xl lg:text-[4rem]
            font-bold leading-[1.1] tracking-tight
            text-[#111827] dark:text-[#E8EDF5]
            mb-6 sm:mb-8
          "
        >
          Intelligent Data Capture &amp; Schedule-Linking Layer for Infrastructure Project Management
        </h1>

        {/* ── Subheadline ── */}
        <p className="
          text-[1rem] sm:text-[1.125rem] lg:text-[1.25rem]
          text-[#6B7280] dark:text-[#9CA3AF]
          max-w-[64ch]
          leading-relaxed
          mb-10 sm:mb-12
        ">
          Intelligence layer that converts messy real-world execution data into reliable, schedule-linked, machine-readable project progress.
        </p>

        {/* ── CTA Buttons ── */}
        <div className="flex flex-col sm:flex-row items-center gap-4">
          {/* Primary - Orange */}
          <a
            href="/workspace"
            id="hero-start-trial"
            className="
              group inline-flex items-center gap-2
              px-6 py-3
              text-[0.95rem] font-medium text-white
              bg-[var(--ib-accent)] hover:bg-[var(--ib-accent-hover)]
              rounded-full transition-colors
              whitespace-nowrap
            "
          >
            Start Free Trial
            <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
          </a>

          {/* Secondary - Outlined */}
          <a
            href="/workspace"
            id="hero-create-account"
            className="
              group inline-flex items-center gap-2
              px-6 py-3
              text-[0.95rem] font-medium
              text-[#4B5563] dark:text-[#D1D5DB]
              bg-white dark:bg-transparent
              border border-[#D1D5DB] dark:border-[#4B5563]
              hover:bg-gray-50 dark:hover:bg-gray-800
              rounded-full transition-colors
              whitespace-nowrap
            "
          >
            <UserPlus size={16} className="text-gray-400" />
            Create Free Account
          </a>
        </div>
      </div>
    </section>
  );
}
