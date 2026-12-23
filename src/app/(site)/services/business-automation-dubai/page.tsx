import { landingMetadata, ServiceLanding } from "@/components/services/ServiceLanding";

const slug = "business-automation-dubai";

export const metadata = landingMetadata(slug);

export default function BusinessAutomationDubaiPage() {
  return <ServiceLanding slug={slug} />;
}
