import { createFileRoute } from "@tanstack/react-router";
import { faqPageSchema, featuredFaqEntries } from "@/data/faq";
import { DownloadSection } from "@/features/home/download-section";
import { FaqSection } from "@/features/home/faq-section";
import { FeaturesSection } from "@/features/home/features-section";
import { HeroSection } from "@/features/home/hero/hero-section";
import { MeetingsSection } from "@/features/home/meetings/meetings-section";
import { ModelsSection } from "@/features/home/models-section";
import { PrivacySection } from "@/features/home/privacy-section";
import { ShortcutsSection } from "@/features/home/shortcuts/shortcuts-section";
import { pageHead } from "@/features/seo/page-head";
import { siteDescription, siteTitle } from "@/features/seo/site-meta";

export const Route = createFileRoute("/")({
  component: HomePage,
  head: () => ({
    ...pageHead({
      description: siteDescription,
      path: "/",
      title: siteTitle,
    }),
    scripts: [
      {
        children: faqPageSchema(featuredFaqEntries),
        type: "application/ld+json",
      },
    ],
  }),
});

function HomePage() {
  return (
    <>
      <HeroSection />
      <ShortcutsSection />
      <MeetingsSection />
      <PrivacySection />
      <ModelsSection />
      <FeaturesSection />
      <DownloadSection />
      <FaqSection />
    </>
  );
}
