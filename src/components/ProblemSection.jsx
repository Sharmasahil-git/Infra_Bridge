"use client";

import { useEffect, useRef } from "react";
import { Layers, GitFork, TrendingDown } from "lucide-react";

/**
 * ProblemSection
 * High-fidelity representation of the "Problem in Hand" section.
 */
export default function ProblemSection() {
  const sectionHeaderRef = useRef(null);
  const cardRefs = useRef([]);

  useEffect(() => {
    const targets = [
      sectionHeaderRef.current,
      ...cardRefs.current.filter(Boolean),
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
      { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
    );

    targets.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  const problemSteps = [
    {
      step: "01",
      title: "Scattered Information",
      badge: "On-Site Reality",
      badgeColor: "bg-[var(--ib-teal-light)] text-[var(--ib-teal)] dark:bg-[#0D2D33] dark:text-[#5ECEDB] border-[var(--ib-teal)]/20",
      iconBg: "bg-[var(--ib-teal-light)] dark:bg-[#0D2D33] text-[var(--ib-teal)] dark:text-[#5ECEDB]",
      icon: Layers,
      content: (
        <>
          On one side sits <strong className="font-semibold text-[var(--ib-ink)] dark:text-[#EAEAEA]">Primavera P6 or MS Project</strong> — clean, structured, and standardized with activity IDs and planned dates. On the other side is site reality: one supervisor types <em>&ldquo;24 inch spool erected&rdquo;</em> in WhatsApp, another writes <em>&ldquo;Line XX installation done&rdquo;</em> in a diary, and a third calls in a voice note. Same work, three conflicting descriptions, and <span className="text-rose-600 dark:text-rose-400 font-medium">zero connection to the schedule</span>.
        </>
      ),
    },
    {
      step: "02",
      title: "The Manual L5/L6 Bottleneck",
      badge: "Human Guesswork",
      badgeColor: "bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/20",
      iconBg: "bg-amber-500/10 dark:bg-amber-500/15 text-amber-700 dark:text-amber-400",
      icon: GitFork,
      content: (
        <>
          A planner must manually read through every unstructured report, <strong className="font-semibold text-[var(--ib-ink)] dark:text-[#EAEAEA]">guess which L5/L6 activity it belongs to</strong>, and update schedules by hand. Even tools like Procore that formalize daily logs leave this last, hardest step — linking field progress to the exact schedule activity — to a human under deadline pressure across every discipline.
        </>
      ),
    },
    {
      step: "03",
      title: "What This Leads To",
      badge: "Poor Results",
      badgeColor: "bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20",
      iconBg: "bg-rose-500/10 dark:bg-rose-500/15 text-rose-600 dark:text-rose-400",
      icon: TrendingDown,
      content: (
        <>
          Because manual mapping is slow and fragmented, <strong className="font-semibold text-[var(--ib-ink)] dark:text-[#EAEAEA]">critical delays are caught weeks late</strong>, progress is tracked inconsistently, and the root causes of problems are never captured — ensuring future projects repeat the exact same expensive mistakes.
        </>
      ),
    },
  ];

  return (
    <section
      id="problem"
      aria-labelledby="problem-heading"
      className="section-slide w-full px-4 sm:px-6 lg:px-10 py-6 lg:py-8 bg-[var(--ib-surface-page)] dark:bg-[#0A0F1A]"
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
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-8 items-center">

            {/* ── Left Column: Problem in Hand ── */}
            <div className="lg:col-span-6 flex flex-col justify-center space-y-4 lg:pr-4">

              {/* Header */}
              <div
                ref={sectionHeaderRef}
                className="anim-section"
              >
                <span className="
                  inline-flex items-center gap-1.5
                  text-[11px] sm:text-xs font-semibold uppercase tracking-[0.16em]
                  text-[var(--ib-teal)] dark:text-[#5ECEDB]
                  mb-2
                ">
                  Field Reality vs. Schedule
                </span>
                <h2
                  id="problem-heading"
                  className="
                    font-display
                    text-2xl sm:text-3xl lg:text-[2.1rem]
                    font-bold leading-[1.12] tracking-[-0.02em]
                    text-[var(--ib-ink)] dark:text-[#E8EDF5] mt-1
                  "
                >
                  Problem in Hand
                </h2>
              </div>

              {/* 3 Step Cards */}
              <div className="space-y-3">
                {problemSteps.map((item, i) => {
                  const Icon = item.icon;
                  return (
                    <div
                      key={item.step}
                      ref={(el) => { cardRefs.current[i] = el; }}
                      className={`anim-ready anim-delay-${i + 1}`}
                    >
                      <div
                        className="
                          group p-4 sm:p-5 rounded-2xl
                          bg-[var(--ib-surface-panel)] dark:bg-[var(--ib-surface-panel-alt)]
                          border border-[var(--ib-navy)]/[0.07] dark:border-white/[0.07]
                          shadow-[0_1px_4px_rgba(15,32,64,0.04)]
                          hover:shadow-[var(--ib-shadow-card-hover)]
                          hover:border-[var(--ib-teal)]/30 dark:hover:border-[var(--ib-teal)]/40
                          hover:-translate-y-[3px]
                          transition-all duration-200
                        "
                      >
                        <div className="flex items-center justify-between mb-3">
                          <div className="flex items-center gap-3">
                            <div className={`w-8 h-8 rounded-xl ${item.iconBg} flex items-center justify-center flex-shrink-0`}>
                              <Icon size={16} strokeWidth={2.2} />
                            </div>
                            <h3 className="text-sm sm:text-[0.92rem] font-bold text-[var(--ib-ink)] dark:text-[#E8EDF5]">
                              <span className="text-[var(--ib-ink-subtle)] dark:text-[var(--ib-ink-subtle)] font-medium mr-1.5">{item.step}.</span>
                              {item.title}
                            </h3>
                          </div>
                          <span className={`text-[10px] font-semibold uppercase tracking-wider px-2.5 py-1 rounded-full border ${item.badgeColor}`}>
                            {item.badge}
                          </span>
                        </div>

                        <p className="text-[0.84rem] sm:text-[0.88rem] leading-[1.65] text-[var(--ib-ink-muted)] dark:text-[var(--ib-ink-subtle)] pl-11">
                          {item.content}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* ── Right Column: Flowchart Photo ── */}
            <div
              ref={(el) => { cardRefs.current[3] = el; }}
              className="lg:col-span-6 flex justify-center items-center anim-ready anim-delay-2"
            >
              <div
                className="
                  relative flex items-center justify-center w-full
                  rounded-2xl sm:rounded-3xl overflow-hidden
                  bg-white dark:bg-white/[0.97]
                  border border-[var(--ib-navy)]/[0.08] dark:border-white/[0.12]
                  shadow-[var(--ib-shadow-card)]
                  hover:shadow-[var(--ib-shadow-card-hover)]
                  hover:-translate-y-[3px]
                  p-3
                  transition-all duration-300
                "
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/problem-flowchart.png"
                  alt="Problem: Site progress is scattered, hard to match, delayed &amp; lost"
                  className="
                    w-auto h-auto
                    max-h-[calc(100vh-12rem)]
                    object-contain rounded-xl sm:rounded-2xl
                  "
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
