import { SiteImage } from "./media";

export interface SiteProductCategory {
  slug: string;
  name: string;
}

export interface SiteProduct {
  slug: string;
  title: string;
  description: string;
  /** Número decimal, ou `null` sem preço. */
  price: number | null;
  sizes: string[];
  formsLink: string | null;
  /** `null` para produto sem categoria (vem no fim). */
  categorySlug: string | null;
  cover: SiteImage | null;
  gallery: SiteImage[];
}

/** Corpo de `GET /api/site/products`, na ordem da loja. */
export interface SiteProducts {
  categories: SiteProductCategory[];
  products: SiteProduct[];
}
