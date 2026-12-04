import { SectionHeader } from "@/components/SectionHeader.component";
import { EmptyState } from "@/components/states";
import { Users } from "lucide-react";

export const TeamEmpty = () => {
  return (
    <section className="container">
      <SectionHeader title="Nossa Equipe" icon={Users} />
      <EmptyState
        title="Nenhum instrutor cadastrado no momento"
        description=""
        className="border bg-card"
      />
    </section>
  );
};
