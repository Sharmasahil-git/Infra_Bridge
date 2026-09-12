import Navbar from "@/components/landing/Navbar";
import HeroSection from "@/components/landing/HeroSection";
import ProblemSection from "@/components/landing/ProblemSection";
import SolutionSection from "@/components/landing/SolutionSection";
import FeaturesSection from "@/components/landing/FeaturesSection";
import TargetUsersSection from "@/components/landing/TargetUsersSection";

/**
 * Landing page — renders complete product sections:
 * Header + Hero + Problem + Solution + Features + Target Users.
 */
export default function HomePage() {
  return (
    <main id="main-content" className="flex-1 flex flex-col">
      <Navbar />
      <HeroSection />
      <ProblemSection />
      <SolutionSection />
      <FeaturesSection />
      <TargetUsersSection />
    </main>
  );
}
