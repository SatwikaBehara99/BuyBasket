import type { Metadata } from "next";
import JourneySection from "@/components/Our-Story/components/JourneySection";
import StoryTimelineSection from "@/components/Our-Story/components/StoryTimelineSection";

export const metadata: Metadata = {
  title: "Our Story",
  description:
    "Learn about BuyBasket — our brand introduction, journey, mission, vision, values, and commitment to clear everyday online shopping.",
};

export default function OurStoryPage() {
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950">
      <JourneySection />
      <StoryTimelineSection />
    </div>
  );
}
