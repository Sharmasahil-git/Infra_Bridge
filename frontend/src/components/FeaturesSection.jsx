"use client";

import { useEffect, useRef } from "react";
import {
  MessageSquare,
  Brain,
  ShieldCheck,
  History,
  Workflow,
  LineChart,
} from "lucide-react";

/**
 * FeaturesSection
 * High-fidelity representation of the "Features" section.
 *
 * 6-card grid with Space Grotesk headings, teal icon containers,
 * amber top-border accent on hover, scroll-triggered staggered reveal.
 */
export default function FeaturesSection() {
  const headerRef = useRef(null);
  const cardRefs = useRef([]);

  useEffect(() => {
    const targets = [
      headerRef.current,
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
      { threshold: 0.10, rootMargin: "0px 0px -40px 0px" }
    );

    targets.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  const features = [
    {
      icon: MessageSquare,
      title: "Zero New Tools to Learn",
      description:
        "Works with whatever site supervisors already produce — a WhatsApp message, paper diary, Excel sheet, or voice note. No forms to fill, no new software to adopt.",
    },
    {
      icon: Brain,
      title: "Understands Meaning, Not Just Text",
      description:
        "Captures real site context so terms like \u201cspool erected\u201d and \u201cinstallation done\u201d get matched to the same activity, even when the wording never matches.",
    },
    {
      icon: ShieldCheck,
      title: "Confidence Score & Human Routing",
      description:
        "When the system isn\u2019t confident, it says so — routing the match to a planner instead of guessing and silently corrupting the schedule. Trustworthy automation by design.",
    },
    {
      icon: History,
      title: "Self-Learning Project Memory",
      description:
        "Every run makes the system smarter. True delay causes and site constraints are remembered so hard-won institutional knowledge survives for future projects.",
    },
    {
      icon: Workflow,
      title: "Direct Schedule Integration",
      description:
        "Automatically syncs verified field progress into Primavera P6 or MS Project L5/L6 activities with complete auditability, cutting the 2\u20133 week reporting lag to zero.",
    },
    {
      icon: LineChart,
      title: "Early Delay Visibility",
      description:
        "Gives leadership real-time line-of-sight on critical path variance weeks earlier, resolving site friction before it compounds into multimillion-dollar claims.",
    },
  ];

  return (
    <section
      id="features"
      aria-labelledby="features-heading"
      className="section-slide w-full px-4 sm:px-6 lg:px-10 py-6 lg:py-8 flex items-center justify-center bg-[var(--ib-surface-page)] dark:bg-[#0A0F1A]"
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
          {/* ── Section Header (Centered) ── */}
          <div
            ref={headerRef}
            className="max-w-3xl mx-auto text-center mb-6 sm:mb-8 anim-section"
          >
            <span className="text-[11px] sm:text-xs font-semibold uppercase tracking-[0.16em] text-[var(--ib-teal)] dark:text-[#5ECEDB]">
              Built for Trust &amp; Scale
            </span>
            <h2
              id="features-heading"
              className="
                font-display
                text-3xl sm:text-4xl lg:text-[2.4rem]
                font-bold leading-[1.12] tracking-[-0.025em]
                text-[var(--ib-ink)] dark:text-[#E8EDF5] mt-2 mb-4
              "
            >
              Intelligent Schedule-Linking Features
            </h2>
            <p className="text-[0.92rem] sm:text-[1.02rem] text-[var(--ib-ink-muted)] dark:text-[var(--ib-ink-subtle)] leading-[1.65] max-w-2xl mx-auto">
              Most digitization tools force a choice: fully automate and risk silently getting it wrong, or stay fully manual and never scale. InfraBridge eliminates that trade-off with confidence scoring.
            </p>
          </div>

          {/* ── 6-Card Grid ── */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
            {features.map((item, i) => {
              const Icon = item.icon;
              // Map stagger: cap at 5 for CSS utility availability
              const delay = Math.min(i, 5);
              return (
                <div
                  key={item.title}
                  ref={(el) => { cardRefs.current[i] = el; }}
                  className={`anim-ready anim-delay-${delay}`}
                >
                  <div
                    className="
                      group relative flex flex-col justify-start h-full
                      p-4 sm:p-5 rounded-2xl
                      bg-[var(--ib-surface-panel)] dark:bg-[var(--ib-surface-panel-alt)]
                      border border-[var(--ib-navy)]/[0.07] dark:border-white/[0.07]
                      shadow-[0_2px_8px_rgba(15,32,64,0.04)]
                      hover:shadow-[var(--ib-shadow-card-hover)]
                      hover:border-[var(--ib-amber,#F07A20)]/30 dark:hover:border-[var(--ib-accent)]/40
                      hover:-translate-y-[3px]
                      transition-all duration-200
                      overflow-hidden
                    "
                  >
                    {/* Amber top accent line on hover */}
                    <div
                      aria-hidden="true"
                      className="
                        absolute top-0 left-0 right-0 h-[3px]
                        bg-[var(--ib-accent)]
                        scale-x-0 group-hover:scale-x-100
                        origin-left
                        transition-transform duration-300 ease-out
                        rounded-t-2xl
                      "
                    />

                    {/* Icon */}
                    <div
                      className="
                        w-11 h-11 rounded-xl mb-5
                        bg-[var(--ib-teal-light)] dark:bg-[#0D2D33]
                        text-[var(--ib-teal)] dark:text-[#5ECEDB]
                        flex items-center justify-center flex-shrink-0
                        group-hover:scale-105
                        transition-transform duration-200
                      "
                    >
                      <Icon size={22} strokeWidth={2} />
                    </div>

                    {/* Title */}
                    <h3
                      className="
                        font-display
                        text-[1.02rem] sm:text-[1.1rem] font-bold
                        text-[var(--ib-ink)] dark:text-[#E8EDF5]
                        leading-snug mb-3
                      "
                    >
                      {item.title}
                    </h3>

                    {/* Description */}
                    <p
                      className="
                        text-[0.9rem] sm:text-[0.96rem]
                        text-[var(--ib-ink-muted)] dark:text-[var(--ib-ink-subtle)]
                        leading-[1.65]
                      "
                    >
                      {item.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
