/**
 * Service da capa (logo e imagens do hero), lida da Api do graduado.
 */

import { SiteClient } from "../core/site-client";
import { SiteCover } from "@/types/graduado";

export const coverService = {
  /**
   * Busca o logo e as imagens do hero (desktop e mobile) numa chamada só.
   */
  get: async (): Promise<SiteCover> => {
    return SiteClient.get<SiteCover>("/api/site/cover");
  },
};
