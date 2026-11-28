"use client";

import { useCallback, useEffect, useId, useState } from "react";
import Link from "next/link";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpRight,
  AtSign,
  Check,
  Eye,
  EyeOff,
  LayoutGrid,
  LoaderCircle,
  LogOut,
  Pencil,
  Plus,
  RotateCcw,
  Trash2,
  Type,
  Upload,
  Wind,
  X,
} from "lucide-react";
import {
  HERO_MODES,
  MASKS,
  MAX_IMAGES,
  MAX_LINKS,
  MEDIA_URL,
  MOTION_HELP,
  REVEALS,
  EMAIL_PATTERN,
  SOCIALS,
  SPEEDS,
  WHATSAPP_PATTERN,
  cleanWhatsapp,
  slugify,
  type MotionSettings,
  type Store,
  type StoredImage,
  type StoredLink,
  type StoredProject,
} from "@/content/store";
import { cn } from "@/lib/cn";
import { videoEmbed } from "@/lib/video";
import { Logo } from "@/components/brand/Logo";
import { GROUP_LABELS, ProjectPreview, STATUS_LABELS, TONES, mainPicture } from "./ProjectPreview";

type Tab = "projects" | "text" | "social" | "motion";
type Gate = "loading" | "signed-out" | "no-password" | "error" | "ready";
type Notice = { kind: "idle" } | { kind: "saving" } | { kind: "saved"; message: string } | { kind: "error"; message: string };
/** What the form is editing: a new project, one you added, or one of the originals. */
type Draft = { mode: "new" | "custom" | "builtIn"; slug: string | null; project: StoredProject };

const HEADERS = { "x-site-panel": "1" };
const isUploadedVideo = (src: string | undefined) => Boolean(src && (src.startsWith("/videos/") || src.startsWith(`${MEDIA_URL}/videos/`)));

/**
 * Saving rewrites the content file, and the dev server reloads the page when that file
 * changes. So the panel keeps its place (tab, chosen project, any open form) in
 * sessionStorage and picks it up again after the reload.
 */
const UI_KEY = "site-panel-ui";
type PanelUi = { tab: Tab; selected: string | null; draft: Draft | null };

function readUi(): PanelUi {
  const fallback: PanelUi = { tab: "projects", selected: null, draft: null };
  if (typeof window === "undefined") return fallback;
  try {
    const saved = JSON.parse(window.sessionStorage.getItem(UI_KEY) ?? "null") as Partial<PanelUi> | null;
    if (!saved) return fallback;
    return {
      tab: saved.tab === "text" || saved.tab === "social" || saved.tab === "motion" ? saved.tab : "projects",
      selected: typeof saved.selected === "string" ? saved.selected : null,
      // A form remembered from before photos and links became lists is dropped rather than half-restored.
      draft: saved.draft && typeof saved.draft === "object" && Array.isArray(saved.draft.project?.links) && Array.isArray(saved.draft.project?.images) ? saved.draft : null,
    };
  } catch {
    return fallback;
  }
}

const blank: StoredProject = {
  slug: "",
  title: "",
  category: "",
  summary: "",
  group: "product",
  featured: false,
  year: String(new Date().getFullYear()),
  statusKind: "development",
  statusLabel: "",
  statusNote: "",
  roleTitle: "",
  roleNote: "",
  stack: [],
  surface: "paper",
  links: [],
  overview: [],
  points: [],
  images: [],
  cover: "",
  mobile: null,
  video: null,
};

const SECTIONS: { id: Tab; label: string; icon: typeof Type; lead: string }[] = [
  {
    id: "projects",
    label: "Projects",
    icon: LayoutGrid,
    lead: "Choose a project to see its card, edit it or take it off the site. Add your own alongside the original case studies.",
  },
  { id: "text", label: "Hero and about", icon: Type, lead: "The two big words on the home page, the line under them, and the paragraphs about you." },
  { id: "social", label: "Contact and social", icon: AtSign, lead: "The email and WhatsApp number every contact button uses, and the profiles linked at the foot of every page." },
  { id: "motion", label: "Motion", icon: Wind, lead: "How the site moves. Visitors who ask their device for reduced motion always get a still site, whatever is chosen here." },
];
const GROUP_ORDER: StoredProject["group"][] = ["product", "ai", "website", "marketing"];

function Field({ label, hint, error, className, children }: { label: string; hint?: string; error?: string | null; className?: string; children: (id: string) => React.ReactNode }) {
  const id = useId();
  return (
    <div className={className}>
      <label htmlFor={id} className="ad-label">
        {label}
      </label>
      {children(id)}
      {error ? <p className="ad-error">{error}</p> : hint ? <p className="ad-hint">{hint}</p> : null}
    </div>
  );
}

function Switch({ checked, onChange, label, hint }: { checked: boolean; onChange: (value: boolean) => void; label: string; hint?: string }) {
  const id = useId();
  return (
    <div className="ad-switch">
      <label htmlFor={id} className="ad-switch__text">
        <span className="block font-semibold">{label}</span>
        {hint ? <span className="ad-hint block">{hint}</span> : null}
      </label>
      <input id={id} type="checkbox" role="switch" checked={checked} onChange={(event) => onChange(event.target.checked)} />
    </div>
  );
}

function Panel({ title, lead, children, className }: { title: string; lead?: React.ReactNode; children: React.ReactNode; className?: string }) {
  const id = useId();
  return (
    <section aria-labelledby={id} className={cn("ad-panel", className)}>
      <h3 id={id} className="ad-panel__title">
        {title}
      </h3>
      {lead ? <p className="ad-panel__lead">{lead}</p> : null}
      {children}
    </section>
  );
}

/** The bar across the top: the logo, the panel's name and, once signed in, the save state and Save. */
function Bar({ children }: { children?: React.ReactNode }) {
  return (
    <header className="ad-bar">
      <Link href="/" className="em-nav__logo" aria-label="The site's home page">
        <Logo />
      </Link>
      <span className="ad-bar__name">Site panel</span>
      {children ? <div className="ad-bar__end">{children}</div> : null}
    </header>
  );
}

/** The screens before the panel: a single card in the middle of the page. */
function GateCard({ title, aside, wide, children }: { title: string; aside: string; wide?: boolean; children: React.ReactNode }) {
  return (
    <>
      <Bar />
      <main id="main" tabIndex={-1} className="ad-gate outline-none">
        <div className={cn("ad-gate__card", wide && "ad-gate__card--wide")}>
          <div className="ad-gate__bar">
            <span className="em-label">Site panel</span>
            <span className="em-label">{aside}</span>
          </div>
          <h1 className="ad-title">{title}</h1>
          {children}
        </div>
      </main>
    </>
  );
}

/** The sign-in screen. The password is ADMIN_PASSWORD from .env.local. */
function SignIn({ onDone }: { onDone: () => void }) {
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const response = await fetch("/api/admin/session", { method: "POST", headers: { ...HEADERS, "Content-Type": "application/json" }, body: JSON.stringify({ password }) });
      const body = await response.json();
      if (response.ok && body.ok) onDone();
      else setError(body.message ?? "Sign-in failed.");
    } catch {
      setError("The server did not answer. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <GateCard title="Sign in" aside="Password protected">
      <p className="ad-lead">Enter the panel password to manage projects, text and motion.</p>
      <form onSubmit={submit} className="mt-7">
        <Field label="Password" error={error}>
          {(id) => (
            <input id={id} type="password" autoComplete="current-password" autoFocus required value={password} onChange={(e) => setPassword(e.target.value)} aria-invalid={Boolean(error)} className="ad-input" />
          )}
        </Field>
        <button type="submit" disabled={busy || !password} className="em-btn em-btn--hot mt-6 w-full justify-center">
          {busy ? <LoaderCircle className="ad-spin" aria-hidden="true" /> : null}
          Sign in
        </button>
      </form>
    </GateCard>
  );
}

function MainButton({ main, label, onClick }: { main: boolean; label: string; onClick: () => void }) {
  return main ? (
    <span className="ad-btn ad-btn--on">
      <Check aria-hidden="true" />
      Main picture
    </span>
  ) : (
    <button type="button" onClick={onClick} className="ad-btn" aria-label={`Make ${label} the main picture`}>
      Make main
    </button>
  );
}

/** A file picker drawn as a button. */
function UploadButton({ busy, disabled, accept, children, onFile }: { busy: boolean; disabled: boolean; accept: string; children: React.ReactNode; onFile: (file: File) => void }) {
  return (
    <label className="ad-btn ad-upload" data-busy={disabled || undefined}>
      {busy ? <LoaderCircle className="ad-spin" aria-hidden="true" /> : <Upload aria-hidden="true" />}
      {children}
      <input
        type="file"
        accept={accept}
        className="sr-only"
        disabled={disabled}
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (file) onFile(file);
        }}
      />
    </label>
  );
}

/** The project form, used for a new project, one you added, and edits to the originals. */
function ProjectForm({ draft, index, written, taken, onChange, onCommit, onCancel, onReset }: {
  draft: Draft;
  /** Its place in the list, so the preview deals the same type plate the work page would. */
  index: number;
  /** The screenshots written into an original case study. They come before the photos added here. */
  written: StoredImage[];
  taken: (slug: string) => boolean;
  onChange: (project: StoredProject) => void;
  onCommit: (project: StoredProject) => void;
  onCancel: () => void;
  onReset?: () => void;
}) {
  const p = draft.project;
  const set = (patch: Partial<StoredProject>) => onChange({ ...p, ...patch });
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState<"image" | "mobile" | "video" | null>(null);
  const address = draft.slug ?? slugify(p.title);

  const commit = () => {
    const title = p.title.trim();
    if (!title) return setError("Give the project a name.");
    if (!address) return setError("The name needs at least one letter or number.");
    if (draft.mode === "new" && taken(address)) return setError(`A project with the address /work/${address} already exists. Use a different name.`);
    if (!p.summary.trim()) return setError("Add a one-sentence summary. It is shown on the project's card and in the orbit on the home page.");
    const links = p.links.map((link) => ({ label: link.label.trim(), href: link.href.trim() })).filter((link) => link.label || link.href);
    if (links.some((link) => !/^https:\/\/\S+$/.test(link.href))) return setError("Every live link needs an address that starts with https://");
    if (p.video && !videoEmbed(p.video.src)) return setError("The video has to be a YouTube, Vimeo or Loom link, an https link to an MP4 or WebM file, or an uploaded file.");
    onCommit({
      ...p,
      title,
      slug: address,
      stack: p.stack.map((item) => item.trim()).filter(Boolean),
      overview: p.overview.map((item) => item.trim()).filter(Boolean),
      points: p.points.map((item) => item.trim()).filter(Boolean),
      links,
      video: p.video ? { src: p.video.src.trim(), caption: p.video.caption.trim() } : null,
    });
  };

  // Ask the server for an upload address, send the file straight to Supabase, then have the server check it.
  const send = async (file: File, kind: "image" | "video") => {
    const json = { ...HEADERS, "Content-Type": "application/json" };
    const ask = await fetch("/api/admin/upload", {
      method: "POST",
      headers: json,
      body: JSON.stringify({ kind, name: p.title || "project", type: file.type, size: file.size }),
    });
    const slot = await ask.json();
    if (!ask.ok || !slot.ok) throw new Error(slot.message ?? `The ${kind} could not be uploaded.`);

    const sent = await fetch(slot.uploadUrl, {
      method: "PUT",
      headers: { "Content-Type": file.type, "cache-control": "max-age=31536000", apikey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "" },
      body: file,
    });
    if (!sent.ok) throw new Error(`The ${kind} could not be sent to storage. Try again.`);

    const check = await fetch("/api/admin/upload", { method: "PUT", headers: json, body: JSON.stringify({ path: slot.path }) });
    const body = await check.json();
    if (!check.ok || !body.ok) throw new Error(body.message ?? `The ${kind} could not be uploaded.`);
    return body.src as string;
  };

  const uploadImage = async (file: File, slot: "image" | "mobile" = "image") => {
    setUploading(slot);
    setError(null);
    try {
      const bitmap = await createImageBitmap(file).catch(() => {
        throw new Error("That file could not be read as an image. Use a PNG, JPG or WebP.");
      });
      const { width, height } = bitmap;
      bitmap.close();
      const src = await send(file, "image");
      const image = { src, width, height, alt: "", caption: "" };
      if (slot === "mobile") set({ mobile: { ...image, alt: p.mobile?.alt ?? "" } });
      else set({ images: [...p.images, image].slice(0, MAX_IMAGES) });
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : "The image could not be uploaded.");
    } finally {
      setUploading(null);
    }
  };

  const uploadVideo = async (file: File) => {
    setUploading("video");
    setError(null);
    try {
      const src = await send(file, "video");
      set({ video: { src, caption: p.video?.caption ?? "" } });
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : "The video could not be uploaded.");
    } finally {
      setUploading(null);
    }
  };

  const setImage = (index: number, patch: Partial<StoredImage>) => set({ images: p.images.map((image, i) => (i === index ? { ...image, ...patch } : image)) });
  const moveImage = (index: number, by: -1 | 1) => {
    const images = [...p.images];
    [images[index], images[index + by]] = [images[index + by], images[index]];
    set({ images });
  };
  const main = mainPicture(written, p)?.src;
  const setLink = (index: number, patch: Partial<StoredLink>) => set({ links: p.links.map((link, i) => (i === index ? { ...link, ...patch } : link)) });
  const badVideo = Boolean(p.video?.src && !videoEmbed(p.video.src));

  return (
    <div className="ad-split">
      <section aria-labelledby="form-heading" className="min-w-0">
        <h2 id="form-heading" className="ad-panel__title !text-[1.875rem]">
          {draft.mode === "new" ? "New project" : `Edit ${p.title || "project"}`}
        </h2>
        {draft.mode === "builtIn" ? (
          <p className="ad-lead !mt-3">
            One of the original case studies. What you change here replaces its name, summary, status and the other details below.
            Its long written sections stay as they are.
          </p>
        ) : null}

        <div className="ad-stack mt-6">
          <Panel title="The basics" lead="What its card on the work page and the orbit on the home page show.">
            <div className="ad-fields">
              <Field className="ad-wide" label="Name" hint={address ? `Address: /work/${address}` : undefined}>
                {(id) => <input id={id} value={p.title} maxLength={60} onChange={(e) => set({ title: e.target.value })} className="ad-input" />}
              </Field>
              <Field className="ad-wide" label="What kind of thing it is" hint="For example: Booking system for a dental clinic">
                {(id) => <input id={id} value={p.category} maxLength={90} onChange={(e) => set({ category: e.target.value })} className="ad-input" />}
              </Field>
              <Field className="ad-wide" label="One-sentence summary">
                {(id) => <textarea id={id} rows={3} value={p.summary} maxLength={260} onChange={(e) => set({ summary: e.target.value })} className="ad-input" />}
              </Field>
              <Field label="Status">
                {(id) => (
                  <select id={id} value={p.statusKind} onChange={(e) => set({ statusKind: e.target.value as StoredProject["statusKind"], statusLabel: "" })} className="ad-input">
                    <option value="live">Live</option>
                    <option value="development">In development</option>
                    <option value="experiment">Experiment</option>
                  </select>
                )}
              </Field>
              <Field label="Status wording (optional)" hint="Replaces the default, for example: Live, access-gated">
                {(id) => <input id={id} value={p.statusLabel} maxLength={40} onChange={(e) => set({ statusLabel: e.target.value })} className="ad-input" />}
              </Field>
              <Field label="Your role" hint="For example: Sole developer">
                {(id) => <input id={id} value={p.roleTitle} maxLength={60} onChange={(e) => set({ roleTitle: e.target.value })} className="ad-input" />}
              </Field>
              <Field label="Year">
                {(id) => <input id={id} value={p.year} maxLength={20} onChange={(e) => set({ year: e.target.value })} className="ad-input" />}
              </Field>
              <Field label="Listed under" hint="The filter it sits in on the work page.">
                {(id) => (
                  <select id={id} value={p.group} onChange={(e) => set({ group: e.target.value as StoredProject["group"] })} className="ad-input">
                    {GROUP_ORDER.map((group) => (
                      <option key={group} value={group}>
                        {GROUP_LABELS[group]}
                      </option>
                    ))}
                  </select>
                )}
              </Field>
              <Field label="Built with" hint="Separate with commas: React, Node.js, PostgreSQL">
                {(id) => <input id={id} value={p.stack.join(", ")} onChange={(e) => set({ stack: e.target.value.split(",").map((item) => item.trimStart()) })} className="ad-input" />}
              </Field>
            </div>
          </Panel>

          <Panel title="Its page" lead="The written sections of its case study.">
            <div className="ad-fields">
              <Field className="ad-wide" label="What it is" hint="A blank line starts a new paragraph. Say only what is true of it today.">
                {(id) => <textarea id={id} rows={6} value={p.overview.join("\n\n")} onChange={(e) => set({ overview: e.target.value.split(/\n\s*\n/) })} className="ad-input" />}
              </Field>
              <Field className="ad-wide" label="What you did" hint="One line each.">
                {(id) => <textarea id={id} rows={5} value={p.points.join("\n")} onChange={(e) => set({ points: e.target.value.split("\n") })} className="ad-input" />}
              </Field>
            </div>
          </Panel>

          <Panel
            title="Live links"
            lead={
              <>
                Optional. Up to {MAX_LINKS}: the live site, an app store page, a demo. Each must start with https://. Leave the label empty to show
                the site&rsquo;s address.
              </>
            }
          >
            {p.links.length > 0 ? (
              <ul className="mt-5 grid gap-4">
                {p.links.map((link, i) => (
                  <li key={i} className="ad-link">
                    <Field label={`Label ${i + 1}`}>
                      {(id) => <input id={id} value={link.label} maxLength={60} placeholder="Live site" onChange={(e) => setLink(i, { label: e.target.value })} className="ad-input" />}
                    </Field>
                    <Field label={`Address ${i + 1}`}>
                      {(id) => <input id={id} type="url" value={link.href} maxLength={300} placeholder="https://" onChange={(e) => setLink(i, { href: e.target.value })} className="ad-input" />}
                    </Field>
                    <button type="button" onClick={() => set({ links: p.links.filter((_, j) => j !== i) })} className="ad-btn ad-btn--danger ad-btn--icon" aria-label={`Remove link ${i + 1}`}>
                      <Trash2 aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}
            {p.links.length < MAX_LINKS ? (
              <button type="button" onClick={() => set({ links: [...p.links, { label: "", href: "" }] })} className="ad-btn mt-5">
                <Plus aria-hidden="true" />
                Add a link
              </button>
            ) : null}
          </Panel>

          <Panel
            title="Pictures"
            lead={
              <>
                Optional. Up to {MAX_IMAGES} photos, PNG, JPG or WebP, up to 6 MB each. The main picture leads its card on the work page, its
                place in the home page orbit and its own page.{" "}
                {written.length > 0 ? "Added photos come after the screenshots already written into this case study." : "Without one, the card shows a type plate."}
              </>
            }
          >
            {written.length > 0 ? (
              <ul className="ad-shots" aria-label="Screenshots written into this case study">
                {written.map((image) => (
                  <li key={image.src} className="ad-shot">
                    {/* eslint-disable-next-line @next/next/no-img-element -- a panel preview of a local file */}
                    <img src={image.src} alt="" />
                    <MainButton main={main === image.src} label={image.alt} onClick={() => set({ cover: image.src })} />
                  </li>
                ))}
              </ul>
            ) : null}
            {p.images.length > 0 ? (
              <ol className="mt-4 grid gap-3">
                {p.images.map((image, i) => (
                  <li key={image.src} className="ad-photo">
                    {/* eslint-disable-next-line @next/next/no-img-element -- a panel preview of a local file */}
                    <img src={image.src} alt="" />
                    <div className="grid gap-4">
                      <Field label={`Describe photo ${i + 1}`} hint="Read aloud by screen readers.">
                        {(id) => <input id={id} value={image.alt} maxLength={200} onChange={(e) => setImage(i, { alt: e.target.value })} className="ad-input" />}
                      </Field>
                      <Field label="Caption" hint="What it shows and when it was taken.">
                        {(id) => <input id={id} value={image.caption} maxLength={240} onChange={(e) => setImage(i, { caption: e.target.value })} className="ad-input" />}
                      </Field>
                      <div className="ad-actions">
                        <MainButton main={main === image.src} label={`photo ${i + 1}`} onClick={() => set({ cover: image.src })} />
                        {i > 0 ? (
                          <button type="button" onClick={() => moveImage(i, -1)} className="ad-btn" aria-label={`Move photo ${i + 1} up`}>
                            <ArrowUp aria-hidden="true" />
                            Earlier
                          </button>
                        ) : null}
                        {i < p.images.length - 1 ? (
                          <button type="button" onClick={() => moveImage(i, 1)} className="ad-btn" aria-label={`Move photo ${i + 1} down`}>
                            <ArrowDown aria-hidden="true" />
                            Later
                          </button>
                        ) : null}
                        <button type="button" onClick={() => set({ images: p.images.filter((_, j) => j !== i) })} className="ad-btn ad-btn--danger">
                          <Trash2 aria-hidden="true" />
                          Remove
                        </button>
                      </div>
                    </div>
                  </li>
                ))}
              </ol>
            ) : null}
            {p.images.length < MAX_IMAGES ? (
              <div className="mt-5">
                <UploadButton busy={uploading === "image"} disabled={Boolean(uploading)} accept="image/png,image/jpeg,image/webp" onFile={(file) => uploadImage(file)}>
                  Add a photo ({p.images.length} of {MAX_IMAGES})
                </UploadButton>
              </div>
            ) : null}

            <div className="mt-7 border-t border-[var(--em-line)] pt-6">
              <p className="ad-label">Phone screenshot (optional)</p>
              <p className="ad-hint">
                Portrait. It joins the ring of real screens on the home page. It does not use a photo slot and is not shown on the
                project&rsquo;s own page.
              </p>
              {p.mobile ? (
                <div className="ad-photo ad-photo--phone mt-4">
                  {/* eslint-disable-next-line @next/next/no-img-element -- a panel preview of a local file */}
                  <img src={p.mobile.src} alt="" />
                  <div className="grid content-start gap-4">
                    <Field label="Describe the phone screenshot" hint="Read aloud by screen readers.">
                      {(id) => (
                        <input id={id} value={p.mobile?.alt ?? ""} maxLength={200} onChange={(e) => p.mobile && set({ mobile: { ...p.mobile, alt: e.target.value } })} className="ad-input" />
                      )}
                    </Field>
                    <div className="ad-actions">
                      <button type="button" onClick={() => set({ mobile: null })} className="ad-btn ad-btn--danger">
                        <Trash2 aria-hidden="true" />
                        Remove
                      </button>
                    </div>
                  </div>
                </div>
              ) : null}
              <div className="mt-4">
                <UploadButton busy={uploading === "mobile"} disabled={Boolean(uploading)} accept="image/png,image/jpeg,image/webp" onFile={(file) => uploadImage(file, "mobile")}>
                  {p.mobile ? "Replace the phone screenshot" : "Add a phone screenshot"}
                </UploadButton>
              </div>
            </div>
          </Panel>

          <Panel
            title="Video"
            lead="Optional. One video. Paste a YouTube, Vimeo or Loom link, or upload an MP4 or WebM up to 50 MB. A link keeps the site light; an upload is stored with the site."
          >
            <div className="ad-fields">
              <Field
                className="ad-wide"
                label="Video link or uploaded file"
                error={badVideo ? "Not a link the site can play yet. Use a YouTube, Vimeo or Loom link, or an https link ending in .mp4 or .webm." : null}
              >
                {(id) => (
                  <input
                    id={id}
                    value={p.video?.src ?? ""}
                    maxLength={300}
                    placeholder="https://www.youtube.com/watch?v=…"
                    onChange={(e) => set({ video: e.target.value ? { src: e.target.value, caption: p.video?.caption ?? "" } : null })}
                    aria-invalid={badVideo}
                    className="ad-input"
                  />
                )}
              </Field>
              <div className="ad-wide ad-actions">
                <UploadButton busy={uploading === "video"} disabled={Boolean(uploading)} accept="video/mp4,video/webm" onFile={uploadVideo}>
                  {isUploadedVideo(p.video?.src) ? "Replace the uploaded video" : "Upload a video file"}
                </UploadButton>
                {p.video ? (
                  <button type="button" onClick={() => set({ video: null })} className="ad-btn ad-btn--danger">
                    <Trash2 aria-hidden="true" />
                    Remove video
                  </button>
                ) : null}
              </div>
              {p.video ? (
                <Field className="ad-wide" label="Video caption" hint="What it shows, for example: A two-minute walkthrough of the owner dashboard.">
                  {(id) => <input id={id} value={p.video?.caption ?? ""} maxLength={240} onChange={(e) => p.video && set({ video: { ...p.video, caption: e.target.value } })} className="ad-input" />}
                </Field>
              ) : null}
            </div>
          </Panel>

          <Panel title="Home page">
            <div className="mt-4">
              <Switch
                checked={p.featured}
                onChange={(value) => set({ featured: value })}
                label="Feature on the home page"
                hint="Brings it forward in the orbit of featured work on the home page. Otherwise it appears on the work page only."
              />
            </div>
          </Panel>
        </div>

        <div className="ad-formbar">
          <p role="alert" className="ad-formbar__msg" data-error={error ? "" : undefined}>
            {error ?? "Nothing is on the site until you apply this and then save."}
          </p>
          <div className="ad-actions">
            {onReset ? (
              <button type="button" onClick={onReset} className="ad-btn">
                <RotateCcw aria-hidden="true" />
                Reset to original
              </button>
            ) : null}
            <button type="button" onClick={onCancel} className="ad-btn">
              Cancel
            </button>
            <button type="button" onClick={commit} className="em-btn em-btn--hot !min-h-10">
              <Check aria-hidden="true" />
              {draft.mode === "new" ? "Add to the list" : "Apply changes"}
            </button>
          </div>
        </div>
      </section>

      <aside className="ad-sticky" aria-label="Preview">
        <p className="ad-hint !mt-0">Preview. This updates as you type.</p>
        <ProjectPreview project={{ ...p, slug: address }} index={index} written={written} />
      </aside>
    </div>
  );
}

/**
 * The site panel. Loads the content store, lets you change it, and saves it to Supabase
 * through /api/admin, which rebuilds the live site. Nothing is saved until Save.
 */
export function AdminPanel() {
  const [gate, setGate] = useState<Gate>("loading");
  const [gateMessage, setGateMessage] = useState("");
  const [store, setStore] = useState<Store | null>(null);
  const [builtIn, setBuiltIn] = useState<StoredProject[]>([]);
  const [written, setWritten] = useState<Record<string, StoredImage[]>>({});
  const [remembered] = useState(readUi);
  const [tab, setTab] = useState<Tab>(remembered.tab);
  const [dirty, setDirty] = useState(false);
  const [notice, setNotice] = useState<Notice>({ kind: "idle" });
  const [selected, setSelected] = useState<string | null>(remembered.selected);
  const [draft, setDraft] = useState<Draft | null>(remembered.draft);

  useEffect(() => {
    try {
      window.sessionStorage.setItem(UI_KEY, JSON.stringify({ tab, selected, draft }));
    } catch {
      // Private windows can refuse storage. The panel still works; it just forgets its place on reload.
    }
  }, [tab, selected, draft]);

  const load = useCallback(async () => {
    try {
      const response = await fetch("/api/admin", { headers: HEADERS });
      const body = await response.json();
      if (response.ok && body.ok) {
        setStore(body.store);
        setBuiltIn(body.builtIn);
        setWritten(body.written ?? {});
        setGate("ready");
      } else if (body.code === "signed_out") setGate("signed-out");
      else if (body.code === "no_password") setGate("no-password");
      else {
        setGateMessage(body.message ?? "The panel could not load the saved content.");
        setGate("error");
      }
    } catch {
      setGateMessage("The panel could not reach the server. Check your connection and reload.");
      setGate("error");
    }
  }, []);

  useEffect(() => {
    // The first load: nothing is set synchronously, state only changes when the request answers.
    const first = window.setTimeout(load, 0);
    return () => window.clearTimeout(first);
  }, [load]);

  // Warn before leaving with unsaved work.
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  // Ctrl+S or Cmd+S presses Save, as in any editor. A disabled Save ignores the click.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "s") {
        event.preventDefault();
        document.getElementById("ad-save")?.click();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  if (gate === "loading") {
    return (
      <>
        <Bar />
        <div className="ad-shell" aria-busy="true">
          <div className="ad-side" aria-hidden="true">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="ad-skel h-11 w-40 shrink-0 lg:w-full" />
            ))}
          </div>
          <main id="main" tabIndex={-1} className="ad-main outline-none">
            <p className="sr-only" role="status">
              Loading the panel
            </p>
            <div className="ad-skel h-12 w-64" aria-hidden="true" />
            <div className="ad-skel mt-4 h-5 w-full max-w-[34rem]" aria-hidden="true" />
            <div className="mt-10 grid gap-3 xl:max-w-[21rem]" aria-hidden="true">
              {[0, 1, 2, 3, 4].map((i) => (
                <div key={i} className="ad-skel h-16" />
              ))}
            </div>
          </main>
        </div>
      </>
    );
  }
  if (gate === "signed-out") return <SignIn onDone={load} />;
  if (gate === "no-password") {
    return (
      <GateCard title="Set a panel password first" aside="Setup" wide>
        <p className="ad-lead">
          Add a line like <code>ADMIN_PASSWORD=your-password</code> (at least 8 characters) to the file <code>.env.local</code> in the
          project folder, then reload this page. On the live site, add it under Environment Variables in the Vercel project settings and
          redeploy.
        </p>
      </GateCard>
    );
  }
  if (gate === "error" || !store) {
    return (
      <GateCard title="The panel could not start" aside="Error" wide>
        <p className="ad-lead !text-[var(--em-blood)]">{gateMessage}</p>
        <button type="button" onClick={() => window.location.reload()} className="em-btn em-btn--ghost mt-6">
          <RotateCcw aria-hidden="true" />
          Reload
        </button>
      </GateCard>
    );
  }

  const change = (next: Store) => {
    setStore(next);
    setDirty(true);
    setNotice({ kind: "idle" });
  };
  const setMotion = <K extends keyof MotionSettings>(key: K, value: MotionSettings[K]) => change({ ...store, motion: { ...store.motion, [key]: value } });

  const save = async () => {
    if (!dirty || notice.kind === "saving") return;
    setNotice({ kind: "saving" });
    try {
      const response = await fetch("/api/admin", { method: "PUT", headers: { ...HEADERS, "Content-Type": "application/json" }, body: JSON.stringify(store) });
      const body = await response.json();
      if (response.status === 401) return setGate("signed-out");
      if (!response.ok || !body.ok) return setNotice({ kind: "error", message: body.message ?? "The changes could not be saved." });
      setStore(body.store);
      setDirty(false);
      setNotice({
        kind: "saved",
        message: body.message ?? (body.published ? "Saved. The live site is rebuilding and will show the changes in a minute or two." : "Saved."),
      });
    } catch {
      setNotice({ kind: "error", message: "The server did not answer. Your changes are still here; try saving again." });
    }
  };

  const signOut = async () => {
    await fetch("/api/admin/session", { method: "DELETE", headers: HEADERS }).catch(() => undefined);
    setGate("signed-out");
  };

  // Every project the panel knows about, with the edits made so far applied.
  const rows = [
    ...builtIn.map((original) => ({
      kind: "builtIn" as const,
      slug: original.slug,
      project: store.overrides[original.slug] ?? original,
      hidden: store.hidden.includes(original.slug),
      edited: Boolean(store.overrides[original.slug]),
    })),
    ...store.projects.map((project) => ({ kind: "custom" as const, slug: project.slug, project, hidden: false, edited: false })),
  ];
  const current = rows.find((row) => row.slug === selected) ?? rows[0];
  const currentIndex = current ? rows.indexOf(current) : 0;
  const taken = (slug: string) => rows.some((row) => row.slug === slug);
  const draftIndex = draft?.slug ? Math.max(0, rows.findIndex((row) => row.slug === draft.slug)) : rows.length;

  const commit = (project: StoredProject) => {
    if (!draft) return;
    if (draft.mode === "new") change({ ...store, projects: [...store.projects, project] });
    else if (draft.mode === "custom") change({ ...store, projects: store.projects.map((p) => (p.slug === draft.slug ? project : p)) });
    else change({ ...store, overrides: { ...store.overrides, [project.slug]: project } });
    setSelected(project.slug);
    setDraft(null);
  };
  const resetOverride = (slug: string) => {
    const overrides = { ...store.overrides };
    delete overrides[slug];
    change({ ...store, overrides });
    setDraft(null);
  };
  const choose = (slug: string) => {
    setSelected(slug);
    setDraft(null);
    // Below the two-column layout the project sits under the list, so bring it into view.
    if (!window.matchMedia("(min-width: 1200px)").matches) {
      window.requestAnimationFrame(() => document.getElementById("project-detail")?.scrollIntoView({ block: "start" }));
    }
  };
  const openForm = (next: Draft) => {
    setDraft(next);
    window.scrollTo({ top: 0 });
  };

  const section = SECTIONS.find((item) => item.id === tab) ?? SECTIONS[0];
  const emailInvalid = !EMAIL_PATTERN.test(store.contact.email.trim());
  const whatsappInvalid = !WHATSAPP_PATTERN.test(cleanWhatsapp(store.contact.whatsapp.trim()));
  const socialProfiles = SOCIALS.filter(({ id }) => /^https:\/\/\S+$/.test(store.social[id].trim())).map(({ id, label }) => ({ id, label }));
  const state = notice.kind === "saving" ? "saving" : notice.kind === "error" ? "error" : dirty ? "dirty" : "saved";
  const stateLabel = { saving: "Saving", error: "Not saved", dirty: "Unsaved changes", saved: "All saved" }[state];

  return (
    <>
      <Bar>
        <span className="ad-state" data-state={state} aria-hidden="true">
          {stateLabel}
        </span>
        <button id="ad-save" type="button" onClick={save} disabled={!dirty || notice.kind === "saving"} className="em-btn em-btn--hot" title="Save (Ctrl+S)">
          {notice.kind === "saving" ? <LoaderCircle className="ad-spin" aria-hidden="true" /> : <Check aria-hidden="true" />}
          <span>
            Save<span className="hidden sm:inline"> changes</span>
          </span>
        </button>
      </Bar>

      <div className="ad-shell">
        <nav className="ad-side" aria-label="Panel">
          <div role="tablist" aria-label="Panel sections" aria-orientation="vertical" className="ad-nav">
            {SECTIONS.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  id={`tab-${item.id}`}
                  aria-selected={tab === item.id}
                  aria-controls="panel"
                  onClick={() => {
                    setTab(item.id);
                    window.scrollTo({ top: 0 });
                  }}
                  className="ad-nav__item"
                >
                  <Icon aria-hidden="true" />
                  {item.label}
                  {item.id === "projects" ? <span className="ad-nav__count">{String(rows.filter((row) => !row.hidden).length).padStart(2, "0")}</span> : null}
                </button>
              );
            })}
          </div>
          <div className="ad-side__foot">
            <a href="/" target="_blank" rel="noopener noreferrer" className="ad-nav__item">
              <ArrowUpRight aria-hidden="true" />
              View the site
              <span className="sr-only">(opens in a new tab)</span>
            </a>
            <button type="button" onClick={signOut} className="ad-nav__item">
              <LogOut aria-hidden="true" />
              Sign out
            </button>
          </div>
        </nav>

        <main id="main" tabIndex={-1} className="ad-main outline-none">
          <div role="tabpanel" id="panel" aria-labelledby={`tab-${tab}`}>
            <header className="ad-head">
              <div>
                <h1 className="ad-title">{section.label}</h1>
                <p className="ad-lead">{section.lead}</p>
              </div>
              {tab === "projects" && !draft ? (
                <button type="button" onClick={() => openForm({ mode: "new", slug: null, project: blank })} className="em-btn em-btn--ghost">
                  <Plus aria-hidden="true" />
                  Add a project
                </button>
              ) : null}
            </header>

            <div role="status" aria-live="polite">
              {notice.kind === "saved" || notice.kind === "error" ? (
                <div className="ad-notice" data-kind={notice.kind}>
                  <p>{notice.message}</p>
                  <button type="button" onClick={() => setNotice({ kind: "idle" })} aria-label="Dismiss">
                    <X className="size-4" aria-hidden="true" />
                  </button>
                </div>
              ) : null}
            </div>

            {/* ---------------------------------------------------------------- projects */}
            {tab === "projects" ? (
              draft ? (
                <ProjectForm
                  key={`${draft.mode}-${draft.slug ?? "new"}`}
                  draft={draft}
                  index={draftIndex}
                  written={draft.mode === "builtIn" && draft.slug ? (written[draft.slug] ?? []) : []}
                  taken={taken}
                  onChange={(project) => setDraft({ ...draft, project })}
                  onCommit={commit}
                  onCancel={() => setDraft(null)}
                  onReset={draft.mode === "builtIn" && draft.slug && store.overrides[draft.slug] ? () => resetOverride(draft.slug as string) : undefined}
                />
              ) : rows.length === 0 ? (
                <div className="ad-panel max-w-xl">
                  <h2 className="ad-panel__title">No projects yet</h2>
                  <p className="ad-panel__lead">Add your first one. It gets a card on the work page as soon as you add it and save.</p>
                  <button type="button" onClick={() => openForm({ mode: "new", slug: null, project: blank })} className="em-btn em-btn--hot mt-5">
                    <Plus aria-hidden="true" />
                    Add a project
                  </button>
                </div>
              ) : (
                <div className="ad-split ad-split--list">
                  <div className="ad-list">
                    {GROUP_ORDER.map((group) => {
                      const inGroup = rows.filter((row) => row.project.group === group);
                      if (inGroup.length === 0) return null;
                      return (
                        <section key={group} className="ad-list__group" aria-label={GROUP_LABELS[group]}>
                          <p className="ad-list__name em-label" aria-hidden="true">
                            <span>{GROUP_LABELS[group]}</span>
                            <span>{String(inGroup.length).padStart(2, "0")}</span>
                          </p>
                          <ul className="grid gap-0.5">
                            {inGroup.map((row) => {
                              const i = rows.indexOf(row);
                              const picture = mainPicture(row.kind === "builtIn" ? (written[row.slug] ?? []) : [], row.project);
                              return (
                                <li key={row.slug}>
                                  <button type="button" aria-current={row.slug === current?.slug} data-hidden={row.hidden || undefined} onClick={() => choose(row.slug)} className="ad-row">
                                    <span className="ad-row__thumb" data-tone={TONES[i % TONES.length]} aria-hidden="true">
                                      {/* eslint-disable-next-line @next/next/no-img-element -- a panel thumbnail */}
                                      {picture ? <img src={picture.src} alt="" loading="lazy" /> : row.project.title.replace(/[^\p{L}\p{N}]/gu, "").slice(0, 2)}
                                    </span>
                                    <span className="min-w-0">
                                      <span className="ad-row__title">{row.project.title}</span>
                                      <span className="ad-row__meta">
                                        {row.hidden ? "Removed" : row.project.statusLabel || STATUS_LABELS[row.project.statusKind]}
                                        {row.project.featured && !row.hidden ? " · Home" : ""}
                                        {row.kind === "custom" ? " · Added here" : row.edited ? " · Edited" : ""}
                                      </span>
                                    </span>
                                    <span className="ad-row__dot" data-kind={row.hidden ? "hidden" : row.project.statusKind} aria-hidden="true" />
                                  </button>
                                </li>
                              );
                            })}
                          </ul>
                        </section>
                      );
                    })}
                  </div>

                  {current ? (
                    <section id="project-detail" aria-labelledby="detail-heading" className="ad-sticky scroll-mt-[calc(var(--ad-bar)+4.5rem)]">
                      <div>
                        <h2 id="detail-heading" className="ad-panel__title !text-[1.875rem] break-words">
                          {current.project.title}
                        </h2>
                        <p className="ad-lead !mt-2">
                          {current.hidden
                            ? "Removed from the site. Put it back to show it again."
                            : current.kind === "custom"
                              ? "A project you added here."
                              : current.edited
                                ? "One of the original case studies, with your edits."
                                : "One of the original case studies."}
                        </p>
                      </div>
                      <div className="ad-actions">
                        <button
                          type="button"
                          aria-label={`Edit ${current.project.title}`}
                          onClick={() => openForm({ mode: current.kind, slug: current.slug, project: current.project })}
                          className="ad-btn ad-btn--primary"
                        >
                          <Pencil aria-hidden="true" />
                          Edit
                        </button>
                        {!current.hidden ? (
                          <a href={`/work/${current.slug}`} target="_blank" rel="noopener noreferrer" className="ad-btn">
                            Open its page
                            <ArrowUpRight aria-hidden="true" />
                            <span className="sr-only">(opens in a new tab)</span>
                          </a>
                        ) : null}
                        {current.kind === "builtIn" && current.edited ? (
                          <button type="button" aria-label={`Reset ${current.project.title} to original`} onClick={() => resetOverride(current.slug)} className="ad-btn">
                            <RotateCcw aria-hidden="true" />
                            Reset to original
                          </button>
                        ) : null}
                        {current.kind === "builtIn" ? (
                          <button
                            type="button"
                            aria-label={`${current.hidden ? "Put back" : "Remove"} ${current.project.title}`}
                            onClick={() => change({ ...store, hidden: current.hidden ? store.hidden.filter((slug) => slug !== current.slug) : [...store.hidden, current.slug] })}
                            className={cn("ad-btn", !current.hidden && "ad-btn--danger")}
                          >
                            {current.hidden ? <Eye aria-hidden="true" /> : <EyeOff aria-hidden="true" />}
                            {current.hidden ? "Put back" : "Remove from site"}
                          </button>
                        ) : (
                          <button
                            type="button"
                            aria-label={`Delete ${current.project.title}`}
                            onClick={() => {
                              change({ ...store, projects: store.projects.filter((p) => p.slug !== current.slug) });
                              setSelected(null);
                            }}
                            className="ad-btn ad-btn--danger"
                          >
                            <Trash2 aria-hidden="true" />
                            Delete
                          </button>
                        )}
                      </div>
                      <ProjectPreview
                        project={current.project}
                        index={currentIndex}
                        dimmed={current.hidden}
                        written={current.kind === "builtIn" ? written[current.slug] : undefined}
                      />
                    </section>
                  ) : null}
                </div>
              )
            ) : null}

            {/* -------------------------------------------------------------------- text */}
            {tab === "text" ? (
              <div className="ad-split">
                <div className="ad-stack">
                  <Panel title="Hero" lead="The first thing on the home page.">
                    <div className="ad-fields">
                      <Field label="First big word">
                        {(id) => <input id={id} value={store.hero.wordOne} maxLength={14} onChange={(e) => change({ ...store, hero: { ...store.hero, wordOne: e.target.value } })} className="ad-input" />}
                      </Field>
                      <Field label="Second big word" hint="Set in oxblood. Leave empty for one word.">
                        {(id) => <input id={id} value={store.hero.wordTwo} maxLength={14} onChange={(e) => change({ ...store, hero: { ...store.hero, wordTwo: e.target.value } })} className="ad-input" />}
                      </Field>
                      <Field className="ad-wide" label="Caption" hint="The paragraph under the big words.">
                        {(id) => <textarea id={id} rows={4} value={store.hero.caption} maxLength={400} onChange={(e) => change({ ...store, hero: { ...store.hero, caption: e.target.value } })} className="ad-input" />}
                      </Field>
                      <Field className="ad-wide" label="Headline" hint="One sentence. The current home page design does not show it; it is kept for when a design does.">
                        {(id) => <input id={id} value={store.hero.heading} maxLength={120} onChange={(e) => change({ ...store, hero: { ...store.hero, heading: e.target.value } })} className="ad-input" />}
                      </Field>
                    </div>
                  </Panel>
                  <Panel title="Availability">
                    <div className="mt-4">
                      <Switch
                        checked={store.availability.open}
                        onChange={(value) => change({ ...store, availability: { ...store.availability, open: value } })}
                        label="Open to new work"
                        hint="Shown on the About section and at the foot of every page."
                      />
                    </div>
                    <Field label="Availability label" className="mt-2">
                      {(id) => <input id={id} value={store.availability.label} maxLength={60} onChange={(e) => change({ ...store, availability: { ...store.availability, label: e.target.value } })} className="ad-input" />}
                    </Field>
                  </Panel>
                  <Panel title="About" lead="Used on the About page and the About section of the home page.">
                    <div className="ad-fields">
                      <Field className="ad-wide" label="Opening paragraph">
                        {(id) => <textarea id={id} rows={6} value={store.about.intro} maxLength={900} onChange={(e) => change({ ...store, about: { ...store.about, intro: e.target.value } })} className="ad-input" />}
                      </Field>
                      <Field className="ad-wide" label="Background paragraph" hint="Leave empty to hide it.">
                        {(id) => <textarea id={id} rows={6} value={store.about.background} maxLength={900} onChange={(e) => change({ ...store, about: { ...store.about, background: e.target.value } })} className="ad-input" />}
                      </Field>
                    </div>
                  </Panel>
                </div>
                <aside className="ad-sticky" aria-label="Preview">
                  <p className="ad-hint !mt-0">Preview of the hero</p>
                  <div className="ad-hero">
                    <p className="ad-hero__words">
                      <span>{store.hero.wordOne.trim() || "Word"}</span>
                      {store.hero.wordTwo.trim() ? <span>{store.hero.wordTwo}</span> : null}
                    </p>
                    <p className="ad-hero__caption">{store.hero.caption.trim() || "Your caption appears here."}</p>
                  </div>
                  <p>
                    <span className="em-chip" data-kind={store.availability.open ? "live" : undefined}>
                      {store.availability.open ? store.availability.label || "Open to new work" : "Not taking new work"}
                    </span>
                  </p>
                </aside>
              </div>
            ) : null}

            {/* ------------------------------------------------------------------ social */}
            {tab === "social" ? (
              <div className="ad-split">
                <div className="ad-stack">
                  <Panel title="Contact" lead="The number is never shown on the site, only a WhatsApp button that opens a chat with it.">
                    <div className="ad-fields">
                      <Field
                        className="ad-wide"
                        label="Business email"
                        hint="Shown at the foot of every page and used by every Email button."
                        error={emailInvalid ? "This is not a full email address, so the old one will be kept." : null}
                      >
                        {(fieldId) => (
                          <input
                            id={fieldId}
                            type="email"
                            value={store.contact.email}
                            maxLength={160}
                            placeholder="business@nexoratechnology.me"
                            aria-invalid={emailInvalid}
                            onChange={(e) => change({ ...store, contact: { ...store.contact, email: e.target.value } })}
                            className="ad-input"
                          />
                        )}
                      </Field>
                      <Field
                        className="ad-wide"
                        label="WhatsApp number"
                        hint="With the country code, e.g. +971 56 361 9584."
                        error={whatsappInvalid ? "Start with + and the country code, or the old number will be kept." : null}
                      >
                        {(fieldId) => (
                          <input
                            id={fieldId}
                            type="tel"
                            value={store.contact.whatsapp}
                            maxLength={30}
                            placeholder="+971"
                            aria-invalid={whatsappInvalid}
                            onChange={(e) => change({ ...store, contact: { ...store.contact, whatsapp: e.target.value } })}
                            className="ad-input"
                          />
                        )}
                      </Field>
                    </div>
                  </Panel>
                  <Panel
                    title="Social links"
                    lead="Paste the full address of each profile. A saved link appears by name at the foot of every page and on the contact page, and as an icon on the e-invoicing page. Leave a box empty to hide it."
                  >
                    <div className="ad-fields">
                      {SOCIALS.map(({ id, label }) => {
                        const value = store.social[id];
                        const invalid = Boolean(value) && !/^https:\/\/\S+$/.test(value.trim());
                        return (
                          <Field key={id} label={label} hint="Must start with https://" error={invalid ? "This needs to start with https:// or it will not be saved." : null}>
                            {(fieldId) => (
                              <input
                                id={fieldId}
                                type="url"
                                value={value}
                                maxLength={300}
                                placeholder="https://"
                                aria-invalid={invalid}
                                onChange={(e) => change({ ...store, social: { ...store.social, [id]: e.target.value } })}
                                className="ad-input"
                              />
                            )}
                          </Field>
                        );
                      })}
                    </div>
                  </Panel>
                </div>
                <aside className="ad-sticky" aria-label="Preview">
                  <p className="ad-hint !mt-0">Preview of the foot of every page</p>
                  <div className="ad-band">
                    <span className="em-label">Email</span>
                    <p className="ad-band__email">{emailInvalid ? "Not a full address yet" : store.contact.email.trim()}</p>
                    <div className="ad-band__foot">
                      {socialProfiles.length > 0 ? (
                        socialProfiles.map((profile) => (
                          <span key={profile.id} className="em-label">
                            {profile.label}
                          </span>
                        ))
                      ) : (
                        <span className="em-label">No profiles yet</span>
                      )}
                      <span className="em-label">Privacy</span>
                    </div>
                  </div>
                </aside>
              </div>
            ) : null}

            {/* ------------------------------------------------------------------ motion */}
            {tab === "motion" ? (
              <div className="grid items-start gap-5 xl:grid-cols-2">
                <Panel title="Style">
                  <div className="ad-fields !grid-cols-1">
                    {(
                      [
                        ["reveal", REVEALS],
                        ["imageMask", MASKS],
                        ["hero", HERO_MODES],
                        ["speed", SPEEDS],
                      ] as const
                    ).map(([key, values]) => (
                      <Field key={key} label={MOTION_HELP[key].label}>
                        {(id) => (
                          <select id={id} value={store.motion[key]} onChange={(e) => setMotion(key, e.target.value as never)} className="ad-input">
                            {values.map((value) => (
                              <option key={value} value={value}>
                                {(MOTION_HELP[key].options as Record<string, string>)[value]}
                              </option>
                            ))}
                          </select>
                        )}
                      </Field>
                    ))}
                  </div>
                </Panel>
                <Panel title="Switches">
                  <div className="mt-4">
                    {(["smoothScroll", "drift", "flowField", "magnetic"] as const).map((key) => (
                      <Switch key={key} checked={store.motion[key]} onChange={(value) => setMotion(key, value)} label={MOTION_HELP[key].label} hint={MOTION_HELP[key].hint} />
                    ))}
                  </div>
                </Panel>
              </div>
            ) : null}
          </div>
        </main>
      </div>
    </>
  );
}
