import { EmberShell } from "@/components/ember/EmberShell";

/** Every public page sits in the Ember frame. The site panel (/admin) has its own layout. */
export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return <EmberShell>{children}</EmberShell>;
}
