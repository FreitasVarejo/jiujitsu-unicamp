/**
 * Adapter para transformar SiteImage em Image (domain model).
 */

import { ImageWidth, SiteClient } from "@/services/core/site-client";
import { SiteImage } from "@/types/graduado";
import { Image } from "@/types/base";

/**
 * Converte uma imagem do site para o formato de Image do domínio, na largura
 * pedida (480 em card e miniatura, 1600 em hero, capa de detalhe e lightbox).
 */
export const resolveSiteImage = (
  file: SiteImage | null | undefined,
  width: ImageWidth,
  alternativeText = ""
): Image | undefined => {
  if (!file?.url) return undefined;
  return {
    url: SiteClient.resolveImageUrl(file.url, width),
    alternativeText,
    focalPoint: file.focalPoint ?? null,
  };
};
