/**
 * Service de eventos, lidos da Api do graduado.
 */

import { HttpError } from "../core/http-client";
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
   * ou está fora do site responde 404, e a chamada falha dizendo isso, em vez
   * de mostrar o status do pedido a quem visita.
   */
  getBySlug: async (slug: string): Promise<SiteEvent> => {
    try {
      return await SiteClient.get<SiteEvent>(
        `/api/site/events/${encodeURIComponent(slug)}`
      );
    } catch (err) {
      if (err instanceof HttpError && err.status === 404) {
        throw new HttpError(404, "Evento não encontrado.");
      }
      throw err;
    }
  },
};
