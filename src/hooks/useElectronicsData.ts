import { useState, useEffect } from 'react';
import { productsApi, categoriesApi, brandsApi, bannersApi } from '../services/electronicsApi';
import type { Product, Category, Brand, Banner, ProductFilters } from '../types/electronics';

export function useProducts(filters?: ProductFilters) {
  const [products, setProducts] = useState<Product[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const fetchProducts = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await productsApi.getAll(filters);
        if (!cancelled) {
          if (res.success && res.data) {
            setProducts(res.data);
            setTotalCount(res.totalCount ?? res.data.length);
          } else {
            setError(res.error ?? 'Unable to load products.');
            setProducts([]);
            setTotalCount(0);
          }
          setLoading(false);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Unable to load products.');
          setLoading(false);
        }
      }
    };
    void fetchProducts();
    return () => { cancelled = true; };
  }, [filters]);

  return { products, totalCount, loading, error };
}

export function useCategories() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const fetchCategories = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await categoriesApi.getAll();
        if (!cancelled) {
          if (res.success && res.data) {
            setCategories(res.data);
          } else {
            setError(res.error ?? 'Unable to load categories.');
          }
          setLoading(false);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Unable to load categories.');
          setLoading(false);
        }
      }
    };
    void fetchCategories();
    return () => { cancelled = true; };
  }, []);

  return { categories, loading, error };
}

export function useBrands() {
  const [brands, setBrands] = useState<Brand[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const fetchBrands = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await brandsApi.getAll();
        if (!cancelled) {
          if (res.success && res.data) {
            setBrands(res.data);
          } else {
            setError(res.error ?? 'Unable to load brands.');
          }
          setLoading(false);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Unable to load brands.');
          setLoading(false);
        }
      }
    };
    void fetchBrands();
    return () => { cancelled = true; };
  }, []);

  return { brands, loading, error };
}

export function useBanners() {
  const [banners, setBanners] = useState<Banner[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const fetchBanners = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await bannersApi.getAll();
        if (!cancelled) {
          if (res.success && res.data) {
            setBanners(res.data);
          } else {
            setError(res.error ?? 'Unable to load banners.');
          }
          setLoading(false);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Unable to load banners.');
          setLoading(false);
        }
      }
    };
    void fetchBanners();
    return () => { cancelled = true; };
  }, []);

  return { banners, loading, error };
}
