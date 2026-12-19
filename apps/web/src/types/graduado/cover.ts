import { SiteImage } from "./media";

/** Corpo de `GET /api/site/cover`: logo e as imagens do hero, na ordem. */
export interface SiteCover {
  logo: SiteImage | null;
  desktop: SiteImage[];
  mobile: SiteImage[];
}
