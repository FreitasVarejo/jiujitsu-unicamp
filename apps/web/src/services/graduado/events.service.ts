/**
 * Service de eventos, lidos da Api do graduado.
 */

import { SiteClient } from "../core/site-client";
import { SiteEvent, SiteEventSummary } from "@/types/graduado";

export const eventsService = {
  /**
   * Busca todos os eventos do site (sumário com capa), do mais recente ao mais antigo.
   */
  getAll: async (): Promise<SiteEventSummary[]> => {
    return SiteClient.get<SiteEventSummary[]>("/api/site/events");
  },

  /**
   * Busca um evento por slug (com descrição e galeria). Slug que não existe
   * ou está fora do site responde 404, e a chamada falha.
   */
  getBySlug: async (slug: string): Promise<SiteEvent> => {
    return SiteClient.get<SiteEvent>(
      `/api/site/events/${encodeURIComponent(slug)}`
    );
  },
};
