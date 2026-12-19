/**
 * Hooks para gerenciar produtos.
 */

import { useMemo } from "react";
import { useFetch } from "@/hooks/core";
import { productsService } from "@/services/graduado/products.service";
import { productAdapter } from "@/adapters/graduado/product.adapter";
import { Product } from "@/types/product";

interface ProductCategory {
  slug: string;
  name: string;
}

interface UseProductsReturn {
  products: Product[];
  categories: ProductCategory[];
  loading: boolean;
  error: Error | null;
}

/**
 * Hook para buscar produtos e categorias (uma chamada só).
 */
export const useProducts = (): UseProductsReturn => {
  const { data, loading, error } = useFetch(
    () => productsService.getAll(),
    [],
    {
      cache: true,
      cacheKey: "products-list",
    }
  );

  const products = useMemo(
    () => (data?.products ?? []).map(productAdapter),
    [data]
  );

  const categories = useMemo(
    () =>
      (data?.categories ?? []).map((cat) => ({
        slug: cat.slug,
        name: cat.name,
      })),
    [data]
  );

  return {
    products,
    categories,
    loading,
    error,
  };
};
