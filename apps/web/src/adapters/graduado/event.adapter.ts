/**
 * Adapter para transformar SiteEvent em Event (domain model).
 */

import { SiteEvent, SiteEventSummary } from "@/types/graduado";
import { Event, EventSummary } from "@/types/event";
import { Image } from "@/types/base";
import { resolveSiteImage } from "./media.adapter";

const emptyImage = (alternativeText: string): Image => ({
  url: "",
  alternativeText,
  focalPoint: null,
});

/**
 * Converte SiteEventSummary para EventSummary (domain model). A capa sai em
 * 480, para o card da lista.
 */
export const eventSummaryAdapter = (raw: SiteEventSummary): EventSummary => {
  const title = raw.title || "";

  return {
    id: raw.slug,
    title,
    date: raw.date || "",
    location: raw.location || "",
    coverImage: resolveSiteImage(raw.cover, 480, title) ?? emptyImage(title),
  };
};

/**
 * Converte SiteEvent para Event (domain model completo). No detalhe a capa
 * sai em 1600; a galeria mostra a miniatura em 480 (`url`) e guarda a de 1600
 * em `fullUrl`, para o lightbox.
 */
export const eventAdapter = (raw: SiteEvent): Event => {
  const summary = eventSummaryAdapter(raw);

  const gallery = (raw.gallery ?? [])
    .map((file) => {
      const thumb = resolveSiteImage(file, 480);
      const full = resolveSiteImage(file, 1600);
      return thumb && full ? { ...thumb, fullUrl: full.url } : undefined;
    })
    .filter((img): img is Image & { fullUrl: string } => img !== undefined);

  return {
    ...summary,
    coverImage:
      resolveSiteImage(raw.cover, 1600, summary.title) ?? summary.coverImage,
    description: raw.description || "",
    category: raw.category || "",
    gallery,
  };
};
