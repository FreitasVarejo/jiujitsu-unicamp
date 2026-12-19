/**
 * Service de produtos e categorias da loja, lidos da Api do graduado.
 */

import { SiteClient } from "../core/site-client";
import { SiteProducts } from "@/types/graduado";

export const productsService = {
  /**
   * Busca as categorias e os produtos da loja numa chamada só, na ordem da loja.
   */
  getAll: async (): Promise<SiteProducts> => {
    return SiteClient.get<SiteProducts>("/api/site/products");
  },
};
