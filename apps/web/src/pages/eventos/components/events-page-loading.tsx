import { LoadingState } from "@/components/states";

export const EventsPageLoading = () => {
  return (
    <LoadingState variant="cards" count={4} label="Carregando eventos..." />
  );
};
