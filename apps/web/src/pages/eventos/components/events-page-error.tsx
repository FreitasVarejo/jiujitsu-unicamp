import { ErrorState } from "@/components/states";

interface EventsPageErrorProps {
  onRetry: () => void;
}

export const EventsPageError = ({ onRetry }: EventsPageErrorProps) => {
  return (
    <ErrorState
      title="Não foi possível carregar os eventos"
      description="Verifique sua conexão e tente de novo em instantes."
      onRetry={onRetry}
    />
  );
};
