/**
 * InfraBridge Design Token System
 * Central source of truth for all brand colors, spacing, typography, and radii.
 * Import these values anywhere you need consistent theming.
 */

export const tokens = {
  colors: {
    /** Brand accent — used for primary CTAs and highlights */
    accent: {
      DEFAULT: "#6C63FF",   // Vibrant indigo-violet
      light:   "#8B85FF",   // Lighter shade for hover states
      dark:    "#4A42D8",   // Darker for active/pressed
    },
    /** Near-black for text and dark buttons */
    ink: {
      DEFAULT: "#0F0E17",
      soft:    "#1C1B2A",
    },
    /** Light backgrounds */
    surface: {
      page:  "#F0F2F8",     // Light gray page background
      card:  "#FFFFFF",     // Card / container background
      hover: "#F5F6FF",     // Subtle hover tint
    },
    /** Dark-mode surfaces */
    dark: {
      page:  "#0A0A14",
      card:  "#13121F",
      hover: "#1E1D2E",
    },
    /** Neutral borders and dividers */
    border: {
      light: "rgba(0,0,0,0.08)",
      dark:  "rgba(255,255,255,0.08)",
    },
    /** Muted text */
    muted: {
      light: "#6B7280",
      dark:  "#9CA3AF",
    },
  },

  radius: {
    card:   "24px",
    pill:   "9999px",
    button: "12px",
    nav:    "14px",
  },

  shadow: {
    card:    "0 4px 40px rgba(0,0,0,0.06), 0 1px 4px rgba(0,0,0,0.04)",
    cardDark:"0 4px 40px rgba(0,0,0,0.4), 0 1px 4px rgba(0,0,0,0.2)",
    button:  "0 2px 12px rgba(108,99,255,0.35)",
  },

  font: {
    sans: "'Inter', 'Geist Sans', sans-serif",
  },
};

export default tokens;
