import { landingMetadata, ServiceLanding } from "@/components/services/ServiceLanding";

const slug = "crm-development-dubai";

export const metadata = landingMetadata(slug);

export default function CrmDevelopmentDubaiPage() {
  return <ServiceLanding slug={slug} />;
}
