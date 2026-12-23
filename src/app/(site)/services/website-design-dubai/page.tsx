import { landingMetadata, ServiceLanding } from "@/components/services/ServiceLanding";

const slug = "website-design-dubai";

export const metadata = landingMetadata(slug);

export default function WebsiteDesignDubaiPage() {
  return <ServiceLanding slug={slug} />;
}
