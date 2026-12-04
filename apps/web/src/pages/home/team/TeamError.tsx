import { SectionHeader } from "@/components/SectionHeader.component";
import { ErrorState } from "@/components/states";
import { Users } from "lucide-react";

type TeamErrorProps = {
  onRetry: () => void;
};

export const TeamError = ({ onRetry }: TeamErrorProps) => {
  return (
    <section className="container">
      <SectionHeader title="Nossa Equipe" icon={Users} />
      <ErrorState
        title="Não foi possível carregar a equipe"
        description="Verifique sua conexão e tente de novo em instantes."
        onRetry={onRetry}
      />
    </section>
  );
};
