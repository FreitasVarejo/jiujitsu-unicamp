/**
 * Cliente das rotas públicas do site na Api do graduado (`/api/site/`).
 *
 * As rotas não têm login nem token. O caminho é relativo: em produção o
 * Traefik manda `jiujitsuunicamp.com.br/api/site/` para a Api, e em dev o Vite
 * faz proxy (`SITE_API_PROXY_TARGET`). `VITE_SITE_API_BASE_URL` é opcional e
 * aponta para outro host; ausente, é a mesma origem.
 */

import { HttpClient, HttpClientOptions } from "./http-client";

/** Larguras que a rota de imagem aceita (`?w=`). */
export type ImageWidth = 160 | 480 | 1600;

const SITE_API_BASE_URL = (
  (import.meta.env.VITE_SITE_API_BASE_URL as string | undefined) ?? ""
)
  .trim()
  .replace(/\/+$/, "");

export class SiteClient {
  /**
   * Resolve a URL relativa de uma imagem do site para a largura pedida.
   */
  static resolveImageUrl(relativeUrl: string, width: ImageWidth): string {
    if (!relativeUrl) return "";
    const separator = relativeUrl.includes("?") ? "&" : "?";
    const withWidth = `${relativeUrl}${separator}w=${width}`;
    if (/^https?:\/\//.test(relativeUrl)) return withWidth;
    return `${SITE_API_BASE_URL}${withWidth}`;
  }

  /**
   * GET de uma rota pública do site, por exemplo `/api/site/team`.
   */
  static get<T>(path: string, options: HttpClientOptions = {}): Promise<T> {
    return HttpClient.get<T>(`${SITE_API_BASE_URL}${path}`, options);
  }
}
