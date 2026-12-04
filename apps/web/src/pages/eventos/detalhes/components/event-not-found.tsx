import { Link } from "react-router-dom";
import { NotFoundState } from "@/components/states";
import { Button } from "@/components/ui/button";

export const EventNotFound = () => {
  return (
    <div className="container py-24">
      <NotFoundState
        title="Evento não encontrado"
        description="O endereço não existe ou o evento foi removido."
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
