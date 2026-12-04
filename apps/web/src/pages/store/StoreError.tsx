import { ErrorState } from "@/components/states";
import { StoreHeader } from "./StoreHeader";

type StoreErrorProps = {
  onRetry: () => void;
};

export const StoreError = ({ onRetry }: StoreErrorProps) => {
  return (
    <div className="container py-12">
      <StoreHeader />

      <ErrorState
        title="Não foi possível carregar a loja"
        description="Verifique sua conexão e tente de novo em instantes."
        onRetry={onRetry}
      />
    </div>
  );
};
