import { SiteImage } from "./media";

/** Item de `GET /api/site/events`. `date` vem em `yyyy-MM-dd`. */
export interface SiteEventSummary {
  slug: string;
  title: string;
  date: string;
  location: string;
  category: string;
  cover: SiteImage | null;
}

/** Corpo de `GET /api/site/events/{slug}`. */
export interface SiteEvent extends SiteEventSummary {
  description: string;
  gallery: SiteImage[];
}
