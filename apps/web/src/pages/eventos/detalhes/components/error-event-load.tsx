import { Link } from "react-router-dom";
import { ErrorState } from "@/components/states";
import { Button } from "@/components/ui/button";

type ErrorEventLoadProps = {
  onRetry: () => void;
};

export const ErrorEventLoad = ({ onRetry }: ErrorEventLoadProps) => {
  return (
    <div className="container py-24">
      <ErrorState
        title="Não foi possível carregar o evento"
        description="Verifique sua conexão e tente de novo em instantes."
        onRetry={onRetry}
        action={
          <Button
            variant="link"
            nativeButton={false}
            render={<Link to="/eventos" />}
          >
            Voltar para Eventos
          </Button>
        }
      />
    </div>
  );
};
