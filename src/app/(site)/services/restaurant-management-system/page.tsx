import { landingMetadata, ServiceLanding } from "@/components/services/ServiceLanding";

const slug = "restaurant-management-system";

export const metadata = landingMetadata(slug);

export default function RestaurantManagementSystemPage() {
  return <ServiceLanding slug={slug} />;
}
