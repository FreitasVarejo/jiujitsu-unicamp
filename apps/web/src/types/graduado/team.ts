import { SiteImage } from "./media";

/** Item de `GET /api/site/team`. `belt`: Branca, Azul, Roxa, Marrom ou Preta. */
export interface SiteTeamMember {
  id: string | number;
  name: string;
  belt: string;
  course: string | null;
  year: number | null;
  photo: SiteImage | null;
}
