/**
 * Adapter para transformar SiteTeamMember em Instructor (domain model).
 */

import { SiteTeamMember } from "@/types/graduado";
import { Instructor } from "@/types/home";
import { Belt, BELT_INFO } from "@/constants/home";
import { resolveSiteImage } from "./media.adapter";

/**
 * Converte a faixa da Api (`Branca`, `Azul`, `Roxa`, `Marrom`, `Preta`) para o
 * `Belt` do site. Faixa desconhecida vira branca.
 */
const parseBelt = (value: unknown): Belt => {
  if (value == null) return Belt.BRANCA;
  const normalized = String(value).toUpperCase();
  const entry = (Object.entries(BELT_INFO) as [string, { id: string }][]).find(
    ([, info]) => info.id === normalized
  );
  return entry ? (Number(entry[0]) as Belt) : Belt.BRANCA;
};

/**
 * Converte SiteTeamMember para Instructor (domain model).
 */
export const instructorAdapter = (raw: SiteTeamMember): Instructor => {
  const name = raw.name || "";

  const photo = resolveSiteImage(raw.photo, 480, name) ?? {
    url: "",
    alternativeText: name,
    focalPoint: null,
  };

  return {
    id: String(raw.id),
    title: name,
    year: raw.year != null ? String(raw.year) : "",
    course: raw.course || "",
    belt: parseBelt(raw.belt),
    photo,
  };
};
