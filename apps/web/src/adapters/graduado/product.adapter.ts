/**
 * Adapter para transformar SiteProduct em Product (domain model).
 */

import { SiteProduct } from "@/types/graduado";
import { Product } from "@/types/product";
import { Image } from "@/types/base";
import { resolveSiteImage } from "./media.adapter";

const compact = (images: (Image | undefined)[]): Image[] =>
  images.filter((img): img is Image => img !== undefined);

/**
 * Converte SiteProduct para Product (domain model). A capa do card sai em
 * 480; a galeria do modal, em 1600 (sem galeria, a capa em 1600 ocupa o lugar).
 */
export const productAdapter = (raw: SiteProduct): Product => {
  const title = raw.title || "";

  const galleryFiles = raw.gallery ?? [];
  const cardImages = compact(
    [raw.cover, ...galleryFiles].map((file) =>
      resolveSiteImage(file, 480, title)
    )
  );
  const gallery = compact(
    (galleryFiles.length > 0 ? galleryFiles : [raw.cover]).map((file) =>
      resolveSiteImage(file, 1600, title)
    )
  );

  return {
    id: raw.slug,
    title,
    description: raw.description || "",
    price:
      raw.price != null
        ? `R$ ${Number(raw.price).toFixed(2).replace(".", ",")}`
        : "",
    category: raw.categorySlug || "",
    sizes: Array.isArray(raw.sizes) ? raw.sizes : [],
    coverImage: cardImages[0] ?? {
      url: "",
      alternativeText: title,
      focalPoint: null,
    },
    gallery,
    formsLink: raw.formsLink || undefined,
  };
};
