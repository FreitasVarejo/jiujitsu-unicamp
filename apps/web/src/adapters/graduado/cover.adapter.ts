/**
 * Adapter para transformar SiteCover em imagens do hero e logo (domain model).
 */

import { SiteCover } from "@/types/graduado";
import { Image } from "@/types/base";
import { resolveSiteImage } from "./media.adapter";

export interface Cover {
  logo: Image | null;
  desktop: Image[];
  mobile: Image[];
}

const LOGO_ALT = "Logo Jiu-Jitsu Unicamp";

/**
 * Converte SiteCover para Cover. O hero usa a largura 1600; o logo aparece
 * pequeno, então usa 480.
 */
export const coverAdapter = (raw: SiteCover): Cover => {
  const toHero = (files: SiteCover["desktop"] | null | undefined): Image[] =>
    (files ?? [])
      .map((file) => resolveSiteImage(file, 1600))
      .filter((img): img is Image => img !== undefined);

  return {
    logo: resolveSiteImage(raw.logo, 480, LOGO_ALT) ?? null,
    desktop: toHero(raw.desktop),
    mobile: toHero(raw.mobile),
  };
};
