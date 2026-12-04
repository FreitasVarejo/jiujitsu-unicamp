import { EmptyState } from "@/components/states";
import { StoreHeader } from "./StoreHeader";

export const StoreEmpty = () => {
  return (
    <div className="container py-12">
      <StoreHeader />

      <EmptyState
        title="Nenhum produto disponível no momento"
        description="Novas peças aparecem aqui quando abrirem as encomendas."
        className="border bg-card"
      />
    </div>
  );
};
