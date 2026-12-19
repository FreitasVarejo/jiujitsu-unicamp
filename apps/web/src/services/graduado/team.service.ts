/**
 * Service da equipe, lida da Api do graduado.
 */

import { SiteClient } from "../core/site-client";
import { SiteTeamMember } from "@/types/graduado";

export const teamService = {
  /**
   * Busca os instrutores no site, da faixa preta à branca.
   */
  getAll: async (): Promise<SiteTeamMember[]> => {
    return SiteClient.get<SiteTeamMember[]>("/api/site/team");
  },
};
