import Hero from "@/components/home/Hero";
import Categories from "@/components/home/Categories";
import FeaturedProducts from "@/components/home/FeaturedProducts";
import Deals from "@/components/home/Deals";
import WhyChooseUs from "@/components/home/WhyChooseUs";
import RecentlyViewedSection from "@/components/home/RecentlyViewedSection";

export const dynamic = "force-dynamic";

export default function Home() {
  return (
    <div className="bg-slate-50 dark:bg-slate-950 min-h-screen">
      <Hero />
      <Categories />
      <FeaturedProducts />
      <div id="deals" className="scroll-mt-20">
        <Deals />
      </div>
      <RecentlyViewedSection />
      <WhyChooseUs />
    </div>
  );
}
