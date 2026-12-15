import { useCallback, useEffect, useRef, useState } from "react";
import type { Page } from "./gallery";

/**
 * Daftar dengan cursor pagination + infinite scroll (hook klien).
 * Pasang `setSentinel` sebagai ref elemen paling bawah; halaman berikutnya dimuat saat elemen
 * itu mendekati layar. `fetchPage` boleh berubah tiap render (disimpan di ref).
 */
export function useInfiniteList<T extends { id: string }>(
  initial: Page<T>,
  fetchPage: (cursor: string) => Promise<Page<T>>,
) {
  const [items, setItems] = useState(initial.items);
  const [cursor, setCursor] = useState(initial.nextCursor);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const [sentinel, setSentinel] = useState<HTMLElement | null>(null);
  const fetchRef = useRef(fetchPage);
  const loadingRef = useRef(false);

  useEffect(() => {
    fetchRef.current = fetchPage;
  });

  const loadMore = useCallback(async () => {
    if (!cursor || loadingRef.current) return;
    loadingRef.current = true;
    setLoading(true);
    setError(false);
    try {
      const page = await fetchRef.current(cursor);
      setItems((prev) => {
        // Jaga-jaga duplikat (mis. halaman yang sama termuat dua kali).
        const seen = new Set(prev.map((item) => item.id));
        return [...prev, ...page.items.filter((item) => !seen.has(item.id))];
      });
      setCursor(page.nextCursor);
    } catch {
      setError(true);
    } finally {
      loadingRef.current = false;
      setLoading(false);
    }
  }, [cursor]);

  // Observer dibuat ulang tiap cursor berubah: observer baru langsung melapor jika
  // sentinel masih terlihat (halaman pendek), jadi halaman berikutnya ikut dimuat.
  useEffect(() => {
    if (!sentinel || !cursor || error) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) void loadMore();
      },
      { rootMargin: "800px 0px" },
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [sentinel, cursor, error, loadMore]);

  /** Ganti seluruh isi dengan halaman pertama yang baru (tombol "Perbarui"). */
  const reset = useCallback((page: Page<T>) => {
    setItems(page.items);
    setCursor(page.nextCursor);
    setError(false);
  }, []);

  return {
    items,
    setItems,
    hasMore: cursor !== null,
    loading,
    error,
    loadMore,
    reset,
    setSentinel,
  };
}
