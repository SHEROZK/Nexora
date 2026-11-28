import "@/components/ember/ember.css";
import "@/app/(site)/work/work.css";
import "@/components/admin/admin.css";

/**
 * The site panel sits in the Ember palette like the public pages, but draws its own frame: a working bar with
 * Save in it, and a sidebar of sections, instead of the site's nav and contact band. The work styles come along
 * so the panel's previews use the same cards the work page does.
 */
export default function PanelLayout({ children }: { children: React.ReactNode }) {
  return (
    <div data-direction="ember" className="ad">
      {children}
    </div>
  );
}
