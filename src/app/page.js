import Navbar from "@/components/Navbar";
import HeroSection from "@/components/HeroSection";
import ProblemSection from "@/components/ProblemSection";
import SolutionSection from "@/components/SolutionSection";
import FeaturesSection from "@/components/FeaturesSection";
import TargetUsersSection from "@/components/TargetUsersSection";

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
