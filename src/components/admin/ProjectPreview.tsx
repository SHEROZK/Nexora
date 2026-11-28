import type { StoredImage, StoredProject } from "@/content/store";
import { cn } from "@/lib/cn";

export const GROUP_LABELS: Record<StoredProject["group"], string> = {
  product: "Products",
  ai: "AI and generative",
  website: "Client websites",
  marketing: "Marketing and content",
};

export const STATUS_LABELS: Record<StoredProject["statusKind"], string> = {
  live: "Live",
  development: "In development",
  experiment: "Experiment",
};

/** The work page deals its type plates paper, ink and oxblood in turn; the panel uses the same order. */
export const TONES = ["ink", "blood", "paper"] as const;
const pad = (n: number) => String(n).padStart(2, "0");

/** The picture a project leads with: the one picked as main, or else its first. */
export function mainPicture(written: StoredImage[], project: StoredProject) {
  const all = [...written, ...project.images];
  return all.find((image) => image.src === project.cover) ?? all[0] ?? null;
}

/**
 * A faithful picture of the project's card on the work page, drawn with the work page's own card styles,
 * followed by the facts its case study and the home page take from it.
 */
export function ProjectPreview({ project, index = 0, dimmed, written = [] }: { project: StoredProject; index?: number; dimmed?: boolean; written?: StoredImage[] }) {
  const title = project.title.trim() || "Project name";
  const stack = project.stack.map((item) => item.trim()).filter(Boolean);
  const picture = mainPicture(written, project);
  const links = project.links.filter((link) => link.href.trim()).length;
  const added = written.length > 0;
  const photos = project.images.length;
  const status = project.statusLabel.trim() || STATUS_LABELS[project.statusKind];

  return (
    <figure className={cn("ad-preview transition-opacity duration-200", dimmed && "opacity-50")}>
      <div className="ad-preview__card">
        <div className="ew-card">
          {picture ? (
            <div className="ew-card__shot">
              {/* Keyed by address so switching projects never leaves the last project's picture on screen while the new one loads. */}
              {/* eslint-disable-next-line @next/next/no-img-element -- a panel preview of an uploaded file */}
              <img key={picture.src} src={picture.src} alt="" className="absolute inset-0 size-full object-cover object-top" />
            </div>
          ) : (
            <div className="ew-card__plate" data-tone={TONES[index % TONES.length]} aria-hidden="true">
              <span className="em-label !text-current opacity-70">{project.category || "What kind of thing it is"}</span>
              <span className="ew-card__plate-title !text-[2.25rem] break-words">{title}</span>
              <span className="ew-card__plate-mark">{pad(index + 1)}</span>
            </div>
          )}
          <div className="ew-card__meta">
            <span className="em-label">
              {pad(index + 1)} · {project.year || "Year"}
            </span>
            <p className="ew-card__title break-words">{title}</p>
            <p className={cn("ew-card__summary", !project.summary.trim() && "italic")}>
              {project.summary.trim() || "Your one-sentence summary appears here."}
            </p>
            <div className="mt-2">
              <span className="em-chip" data-kind={project.statusKind}>
                {status}
              </span>
            </div>
          </div>
        </div>
      </div>

      <dl className="ad-facts">
        <div>
          <dt className="em-label">Address</dt>
          <dd className="font-mono text-[0.8125rem] !font-normal">/work/{project.slug || "…"}</dd>
        </div>
        <div>
          <dt className="em-label">Listed under</dt>
          <dd>{GROUP_LABELS[project.group]}</dd>
        </div>
        <div>
          <dt className="em-label">Home page</dt>
          <dd>{project.featured ? "In the orbit of featured work" : "Work page only"}</dd>
        </div>
        {project.roleTitle.trim() ? (
          <div>
            <dt className="em-label">Role</dt>
            <dd>{project.roleTitle}</dd>
          </div>
        ) : null}
        {stack.length > 0 ? (
          <div>
            <dt className="em-label">Built with</dt>
            <dd>{stack.join(", ")}</dd>
          </div>
        ) : null}
        <div>
          <dt className="em-label">On its page</dt>
          <dd>
            {[
              photos > 0 ? `${photos} ${added ? "added " : ""}photo${photos === 1 ? "" : "s"}` : added ? `${written.length} written screenshots` : "No photos",
              project.video ? "a video" : null,
              links > 0 ? `${links} live link${links === 1 ? "" : "s"}` : null,
            ]
              .filter(Boolean)
              .join(", ")}
          </dd>
        </div>
      </dl>
      <figcaption className="ad-caption">
        Its card on the work page.{" "}
        {picture ? "The main picture leads the card and the case study." : "With no picture, the card shows a type plate instead."}
      </figcaption>
    </figure>
  );
}
