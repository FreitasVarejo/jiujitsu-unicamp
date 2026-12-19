/**
 * Hooks para gerenciar Hero e Logo.
 */

import { useMemo } from "react";
import { useFetch } from "@/hooks/core";
import { useIsDesktop } from "@/hooks/ui/use-is-desktop.hook";
import { coverService } from "@/services/graduado/cover.service";
import { Cover, coverAdapter } from "@/adapters/graduado/cover.adapter";
import { Image } from "@/types/base";

interface UseHeroImagesReturn {
  imagesToShow: Image[];
  logo: Image | null;
  isLoading: boolean;
  error: Error | null;
  carouselKey: "desktop" | "mobile";
}

const EMPTY_COVER: Cover = { logo: null, desktop: [], mobile: [] };

/**
 * Hook para buscar e gerenciar imagens do Hero carousel e o logo.
 */
export const useHeroImages = (): UseHeroImagesReturn => {
  const isMediumOrLarger = useIsDesktop();

  const {
    data: rawCover,
    loading,
    error,
  } = useFetch(() => coverService.get(), [], {
    cache: true,
    cacheKey: "site-cover",
  });

  const cover: Cover = useMemo(
    () => (rawCover ? coverAdapter(rawCover) : EMPTY_COVER),
    [rawCover]
  );

  const carouselKey: "desktop" | "mobile" = useMemo(
    () => (isMediumOrLarger ? "desktop" : "mobile"),
    [isMediumOrLarger]
  );

  const imagesToShow = useMemo(
    () => (isMediumOrLarger ? cover.desktop : cover.mobile),
    [isMediumOrLarger, cover]
  );

  return {
    imagesToShow,
    logo: cover.logo,
    isLoading: !loading,
    error,
    carouselKey,
  };
};
