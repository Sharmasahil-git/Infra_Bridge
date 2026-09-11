"use client";

import { useEffect, useRef } from "react";
import {
  HardHat,
  CalendarClock,
  Briefcase,
  Users,
  LineChart,
  History,
  ArrowRight,
} from "lucide-react";

/**
 * TargetUsersSection
 * High-fidelity representation of the "Target Users" section.
 * Alternating ribbon design in navy/teal palette with scroll-triggered stagger.
 */
export default function TargetUsersSection() {
  const headerRef = useRef(null);
  const rowRefs = useRef([]);
  const ctaRef = useRef(null);

  useEffect(() => {
    const targets = [
      headerRef.current,
      ...rowRefs.current.filter(Boolean),
      ctaRef.current,
    ].filter(Boolean);

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.10, rootMargin: "0px 0px -40px 0px" }
    );

    targets.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  const targetUsers = [
    {
      role: "Site Supervisors & Engineers",
      icon: HardHat,
      index: "01",
      align: "left",
      tooltip: "Report work naturally via WhatsApp, audio, or paper diary — zero new software to learn.",
    },
    {
      role: "Project Planners & Schedulers",
      icon: CalendarClock,
      index: "02",
      align: "right",
      tooltip: "Get real-time, pre-linked progress mapped directly to P6/MS Project activities.",
    },
    {
      role: "Project Managers",
      icon: Briefcase,
      index: "03",
      align: "left",
      tooltip: "Gain early delay visibility weeks before critical path variance becomes a crisis.",
    },
    {
      role: "Contractors & Discipline Teams",
      icon: Users,
      index: "04",
      align: "right",
      tooltip: "Work off one unified, current picture of site progress instead of conflicting logs.",
    },
    {
      role: "Project Control & Analytics Teams",
      icon: LineChart,
      index: "05",
      align: "left",
      tooltip: "Access clean, structured field data ready for instant forecasting and reporting.",
    },
    {
      role: "Future Project Planning Teams",
      icon: History,
      index: "06",
      align: "right",
      tooltip: "Inherit a searchable historical memory of delay causes and site constraints.",
    },
  ];

  return (
    <section
      id="target-users"
      aria-labelledby="target-users-heading"
      className="section-slide w-full px-4 sm:px-6 lg:px-10 py-6 lg:py-8 flex items-center justify-center bg-[var(--ib-surface-panel)] dark:bg-[#060C16]"
    >
      {/* ── Max-width wrapper ── */}
      <div className="max-w-[1280px] w-full mx-auto">

        {/* ── Main Content Container ── */}
        <div
          className="
            bg-[var(--ib-surface-card)] dark:bg-[var(--ib-surface-panel)]
            border border-[var(--ib-navy)]/[0.08] dark:border-white/[0.07]
            rounded-[24px] sm:rounded-[28px]
            p-4 sm:p-6 lg:p-8
            shadow-[var(--ib-shadow-card)]
            transition-colors duration-200
          "
        >
          {/* ── Section Header ── */}
          <div
            ref={headerRef}
            className="max-w-3xl mx-auto text-center mb-8 sm:mb-10 anim-section"
          >
            <span className="text-[11px] sm:text-xs font-semibold uppercase tracking-[0.16em] text-[var(--ib-teal)] dark:text-[#5ECEDB]">
              Who It&apos;s Built For
            </span>
            <h2
              id="target-users-heading"
              className="
                font-display
                text-3xl sm:text-4xl lg:text-[2.4rem]
                font-bold leading-[1.12] tracking-[-0.025em] uppercase
                text-[var(--ib-ink)] dark:text-[#E8EDF5] mt-2 mb-4
              "
            >
              Target Users
            </h2>
            <p className="text-[0.92rem] sm:text-[1.02rem] text-[var(--ib-ink-muted)] dark:text-[var(--ib-ink-subtle)] leading-[1.65] max-w-2xl mx-auto">
              InfraBridge aligns every stakeholder across the capital project hierarchy — delivering automated schedule intelligence without disrupting field workflows.
            </p>
          </div>

          {/* ── Alternating Ribbon Pills ── */}
          <div className="relative max-w-4xl mx-auto flex flex-col space-y-3 sm:space-y-4">
            {targetUsers.map((item, index) => {
              const Icon = item.icon;
              const isLeft = item.align === "left";
              const isLast = index === targetUsers.length - 1;
              const delay = Math.min(index, 5);

              return (
                <div
                  key={item.role}
                  ref={(el) => { rowRefs.current[index] = el; }}
                  className={`relative w-full anim-ready anim-delay-${delay}`}
                >
                  {/* ── Diagonal fold connector ── */}
                  {!isLast && (
                    <div
                      aria-hidden="true"
                      className={`
                        hidden sm:block absolute z-0 pointer-events-none
                        top-[calc(100%-10px)] h-7 w-28 md:w-36
                        ${
                          isLeft
                            ? "right-[26%] md:right-[28%] rotate-[28deg]"
                            : "left-[26%] md:left-[28%] -rotate-[28deg]"
                        }
                        bg-[var(--ib-navy)] dark:bg-[#1A2540]
                        rounded-sm opacity-70
                        shadow-[inset_0_2px_4px_rgba(0,0,0,0.25)]
                        transition-colors duration-200
                      `}
                    />
                  )}

                  {/* ── Row Container ── */}
                  <div
                    className={`
                      relative z-10 w-full flex items-center
                      ${isLeft ? "justify-start" : "justify-end"}
                    `}
                  >
                    <div
                      title={item.tooltip}
                      className={`
                        group relative flex items-center w-full sm:w-[88%] lg:w-[84%]
                        transition-all duration-200
                        ${isLeft ? "flex-row" : "flex-row-reverse"}
                      `}
                    >
                      {/* ── Circular Icon Anchor ── */}
                      <div
                        className="
                          relative z-20 flex-shrink-0
                          w-14 h-14 sm:w-16 sm:h-16
                          rounded-full
                          bg-[var(--ib-navy)] dark:bg-[#1A2540]
                          text-white dark:text-[#8CAFD4]
                          flex items-center justify-center
                          shadow-[0_4px_16px_rgba(15,32,64,0.30)]
                          border-2 border-white dark:border-[#243050]
                          group-hover:scale-105 group-hover:bg-[var(--ib-navy-hover)]
                          transition-all duration-200
                        "
                      >
                        <Icon className="w-6 h-6 sm:w-7 sm:h-7" strokeWidth={2.2} />
                      </div>

                      {/* ── Ribbon Pill ── */}
                      <div
                        className={`
                          relative z-10 flex-1 flex items-center justify-between
                          h-14 sm:h-16
                          rounded-full
                          border transition-all duration-200
                          shadow-[0_3px_12px_rgba(15,32,64,0.08)]
                          group-hover:shadow-[0_8px_28px_rgba(15,32,64,0.18)] dark:group-hover:shadow-[0_8px_28px_rgba(0,0,0,0.4)]
                          group-hover:scale-[1.015]
                          ${
                            isLeft
                              ? "-ml-7 sm:-ml-8 pl-10 sm:pl-12 pr-5 sm:pr-8 text-left bg-gradient-to-r from-[var(--ib-navy)] to-[var(--ib-navy-hover)] border-[var(--ib-navy)]/30 text-white dark:from-[#1A2540] dark:to-[#243050] dark:border-[#2E3D60]/50"
                              : "-mr-7 sm:-mr-8 pr-10 sm:pr-12 pl-5 sm:pl-8 text-right bg-gradient-to-l from-[var(--ib-teal-light)] to-[#D0EBF0] border-[var(--ib-teal)]/25 text-[var(--ib-navy)] dark:from-[#0D2D33] dark:to-[#132D35] dark:border-[var(--ib-teal)]/20 dark:text-[#8CDDE8]"
                          }
                        `}
                      >
                        {/* Left-aligned pill content */}
                        {isLeft ? (
                          <>
                            <h3 className="font-display text-base sm:text-lg font-bold tracking-tight leading-snug truncate sm:overflow-visible">
                              {item.role}
                            </h3>
                            <span
                              className="
                                hidden md:inline-flex items-center text-xs font-semibold
                                px-3 py-1 rounded-full
                                bg-white/15 text-white
                                ml-4 flex-shrink-0
                                tracking-wider uppercase
                              "
                            >
                              {item.index}
                            </span>
                          </>
                        ) : (
                          /* Right-aligned pill content */
                          <>
                            <span
                              className="
                                hidden md:inline-flex items-center text-xs font-semibold
                                px-3 py-1 rounded-full
                                bg-[var(--ib-navy)]/10 dark:bg-white/10
                                text-[var(--ib-navy)] dark:text-[#8CDDE8]
                                mr-4 flex-shrink-0
                                tracking-wider uppercase
                              "
                            >
                              {item.index}
                            </span>
                            <h3 className="font-display text-base sm:text-lg font-bold tracking-tight leading-snug truncate sm:overflow-visible">
                              {item.role}
                            </h3>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* ── Call to Action: Get Started ── */}
          <div
            ref={ctaRef}
            className="mt-10 sm:mt-12 flex flex-col items-center justify-center text-center anim-ready anim-delay-5"
          >
            <a
              href="/workspace"
              id="target-users-get-started"
              className="
                group inline-flex items-center gap-2.5
                px-10 py-4 sm:px-12 sm:py-4.5
                text-base sm:text-lg font-semibold text-white
                bg-[var(--ib-accent)] hover:bg-[var(--ib-accent-hover)] active:bg-[#C05C08]
                rounded-full
                shadow-[var(--ib-shadow-btn)]
                hover:shadow-[0_6px_28px_rgba(240,122,32,0.42)]
                transition-all duration-200
                focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ib-accent)] focus-visible:ring-offset-2
                whitespace-nowrap
              "
            >
              Get Started
              <ArrowRight
                size={18}
                aria-hidden="true"
                className="group-hover:translate-x-1 transition-transform duration-200"
              />
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
