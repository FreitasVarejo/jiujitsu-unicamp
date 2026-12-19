export interface Image {
  url: string;
  alternativeText: string;
  focalPoint?: { x: number; y: number } | null;
  /** Versão em tamanho cheio, para o lightbox, quando `url` é uma miniatura. */
  fullUrl?: string;
}

export interface BaseEntity {
  id: string;
  title: string;
}
