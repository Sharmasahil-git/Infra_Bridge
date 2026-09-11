import { Inter, Space_Grotesk } from "next/font/google";
import ThemeProvider from "@/components/ThemeProvider";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
  weight: ["400", "500", "600"],
});

const spaceGrotesk = Space_Grotesk({
  variable: "--font-space-grotesk",
  subsets: ["latin"],
  display: "swap",
  weight: ["500", "600", "700"],
});

export const metadata = {
  title: "InfraBridge — Bridge the Gap Between Planning and Execution",
  description:
    "InfraBridge unifies your infrastructure workflows in one intelligent platform — from sprint planning to live deployment, with full observability and zero context-switching.",
  keywords: ["infrastructure", "devops", "planning", "execution", "observability"],
  openGraph: {
    title: "InfraBridge",
    description: "Unify your infrastructure workflows in one intelligent platform.",
    type: "website",
  },
};

export default function RootLayout({ children }) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${inter.variable} ${spaceGrotesk.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-[--ib-surface-page] transition-colors duration-200">
        {/* next-themes wraps the page; class strategy drives Tailwind dark: variants */}
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
