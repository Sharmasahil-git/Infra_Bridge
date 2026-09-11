"use client";

import { useEffect, useRef } from "react";
import { FileText, Cpu, BarChart3, CheckCircle2 } from "lucide-react";

/**
 * SolutionSection
 * High-fidelity representation of the "Our Solution" section.
 */
export default function SolutionSection() {
  const headerRef = useRef(null);
  const cardRefs = useRef([]);
  const pipelineRef = useRef(null);

  useEffect(() => {
    const targets = [
      headerRef.current,
      ...cardRefs.current.filter(Boolean),
      pipelineRef.current,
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

  const solutionPillars = [
    {
      step: "01",
      title: "Collect Daily Site Updates",
      badge: "Steps 1 – 2",
      badgeColor: "bg-[var(--ib-teal-light)] text-[var(--ib-teal)] dark:bg-[#0D2D33] dark:text-[#5ECEDB] border-[var(--ib-teal)]/20",
      iconBg: "bg-[var(--ib-teal-light)] dark:bg-[#0D2D33] text-[var(--ib-teal)] dark:text-[#5ECEDB]",
      icon: FileText,
      description: (
        <>
          Site supervisors don&apos;t have to change how they communicate. Whether work is reported through <strong className="font-semibold text-[var(--ib-ink)] dark:text-[#EAEAEA]">WhatsApp messages, paper diaries, spreadsheets, or voice notes</strong>, InfraBridge reads the updates and extracts key details — what was done, how much, and where.
        </>
      ),
    },
    {
      step: "02",
      title: "Connect Work to the Schedule",
      badge: "Steps 3 – 4",
      badgeColor: "bg-[var(--ib-navy)]/[0.07] text-[var(--ib-navy)] dark:bg-white/[0.06] dark:text-[#8CAFD4] border-[var(--ib-navy)]/15 dark:border-white/10",
      iconBg: "bg-[var(--ib-navy)]/[0.07] dark:bg-white/[0.06] text-[var(--ib-navy)] dark:text-[#8CAFD4]",
      icon: Cpu,
      description: (
        <>
          Instead of planners spending hours manually guessing which task a site note belongs to, InfraBridge <strong className="font-semibold text-[var(--ib-ink)] dark:text-[#EAEAEA]">matches daily work directly to the right activity in Primavera P6 or MS Project</strong> — keeping the schedule current without manual data entry.
        </>
      ),
    },
    {
      step: "03",
      title: "Catch Delays Early & Remember Lessons",
      badge: "Steps 5 – 7",
      badgeColor: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20",
      iconBg: "bg-emerald-500/10 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-400",
      icon: BarChart3,
      description: (
        <>
          Project managers <strong className="font-semibold text-[var(--ib-ink)] dark:text-[#EAEAEA]">spot delays weeks before they become expensive problems</strong>, giving teams time to act early. Plus, every delay reason and site learning is saved automatically so future projects don&apos;t repeat the same mistakes.
        </>
      ),
    },
  ];

  return (
    <section
      id="solution"
      aria-labelledby="solution-heading"
      className="section-slide w-full px-4 sm:px-6 lg:px-10 py-6 lg:py-8 bg-[var(--ib-surface-panel)] dark:bg-[#060C16]"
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
            className="max-w-3xl mb-6 sm:mb-8 anim-section"
          >
            <span className="text-[11px] sm:text-xs font-semibold uppercase tracking-[0.16em] text-[var(--ib-teal)] dark:text-[#5ECEDB]">
              How It Works
            </span>
            <h2
              id="solution-heading"
              className="
                font-display
                text-2xl sm:text-3xl lg:text-[2.1rem]
                font-bold leading-[1.12] tracking-[-0.02em]
                text-[var(--ib-ink)] dark:text-[#E8EDF5] mt-1.5 mb-4
              "
            >
              Our Solution
            </h2>
            <p className="text-[0.92rem] sm:text-base text-[var(--ib-ink-muted)] dark:text-[var(--ib-ink-subtle)] leading-[1.65]">
              InfraBridge automatically turns messy daily site updates into clear, up-to-date project progress. No more manual guessing, lost notes, or waiting weeks to know if a project is falling behind.
            </p>
          </div>

          {/* ── 3 Solution Capability Cards ── */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5 mb-8 sm:mb-10">
            {solutionPillars.map((pillar, i) => {
              const Icon = pillar.icon;
              return (
                <div
                  key={pillar.step}
                  ref={(el) => { cardRefs.current[i] = el; }}
                  className={`anim-ready anim-delay-${i + 1}`}
                >
                  <div
                    className="
                      group flex flex-col justify-between h-full
                      p-5 sm:p-6 rounded-2xl
                      bg-[var(--ib-surface-panel)] dark:bg-[var(--ib-surface-panel-alt)]
                      border border-[var(--ib-navy)]/[0.07] dark:border-white/[0.07]
                      shadow-[0_1px_4px_rgba(15,32,64,0.04)]
                      hover:shadow-[var(--ib-shadow-card-hover)]
                      hover:border-[var(--ib-teal)]/30 dark:hover:border-[var(--ib-teal)]/40
                      hover:-translate-y-[3px]
                      transition-all duration-200
                    "
                  >
                    <div>
                      <div className="flex items-center justify-between mb-4">
                        <div className={`w-9 h-9 rounded-xl ${pillar.iconBg} flex items-center justify-center flex-shrink-0 group-hover:scale-105 transition-transform duration-200`}>
                          <Icon size={18} strokeWidth={2.2} />
                        </div>
                        <span className={`text-[10px] font-semibold uppercase tracking-wider px-2.5 py-1 rounded-full border ${pillar.badgeColor}`}>
                          {pillar.badge}
                        </span>
                      </div>

                      <h3 className="font-display text-sm sm:text-base font-bold text-[var(--ib-ink)] dark:text-[#E8EDF5] mb-3">
                        <span className="text-[var(--ib-ink-subtle)] font-medium mr-1.5">{pillar.step}.</span>
                        {pillar.title}
                      </h3>

                      <p className="text-[0.84rem] sm:text-[0.88rem] leading-[1.65] text-[var(--ib-ink-muted)] dark:text-[var(--ib-ink-subtle)]">
                        {pillar.description}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* ── Bottom Section: 7-Step Workflow Pipeline Diagram ── */}
          <div
            ref={pipelineRef}
            className="pt-5 border-t border-[var(--ib-navy)]/[0.07] dark:border-white/[0.07] anim-ready anim-delay-4"
          >
            <div className="flex items-center justify-between mb-5 px-1">
              <span className="
                inline-flex items-center gap-2
                text-xs font-bold uppercase tracking-wider
                text-white dark:text-[#E8EDF5]
                bg-[var(--ib-teal)] dark:bg-[var(--ib-teal)]/80
                px-3 py-1.5 rounded-full
              ">
                Automated End-to-End Pipeline
              </span>
              <div className="flex items-center gap-1.5 text-xs text-[var(--ib-teal)] dark:text-[#5ECEDB] font-semibold">
                <CheckCircle2 size={13} />
                <span>Continuous Verification Loop</span>
              </div>
            </div>

            <div
              className="
                relative w-full
                rounded-2xl sm:rounded-3xl overflow-hidden
                bg-white dark:bg-white/[0.97]
                border border-[var(--ib-navy)]/[0.08] dark:border-white/[0.12]
                shadow-[var(--ib-shadow-card)]
                hover:shadow-[var(--ib-shadow-card-hover)]
                p-4 sm:p-6
                transition-all duration-300
                flex justify-center items-center
              "
            >
              {/* Decorative teal top border */}
              <div aria-hidden="true" className="absolute top-0 left-0 right-0 h-[3px] bg-[var(--ib-teal)] rounded-t-2xl anim-pipeline" />

              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/workflow.png"
                alt="Our Solution Workflow: 1. Input from Site -> 2. Extract Information -> 3. Match with Plan -> 4. Update Progress -> 5. Show Results -> 6. Use for Better Decisions -> 7. Save for Future"
                className="w-full h-auto object-cover object-center aspect-[21/6] lg:aspect-[24/6] rounded-xl"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
