/**
 * Tipos da resposta da Api do graduado (módulo Site, rotas públicas `/api/site/`).
 * Representam a estrutura crua antes da conversão para os modelos de domínio.
 */

/** Imagem do site. `url` é relativo (`/api/site/images/<sha256>.webp`); `x` e `y` do ponto focal vêm em %. */
export interface SiteImage {
  url: string;
  width: number;
  height: number;
  focalPoint: { x: number; y: number } | null;
}
