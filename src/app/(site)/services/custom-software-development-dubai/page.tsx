import { landingMetadata, ServiceLanding } from "@/components/services/ServiceLanding";

const slug = "custom-software-development-dubai";

export const metadata = landingMetadata(slug);

export default function CustomSoftwareDevelopmentDubaiPage() {
  return <ServiceLanding slug={slug} />;
}
