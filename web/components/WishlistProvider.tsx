"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { getSupabase } from "../lib/supabase";

const STORAGE_KEY = "realtravo:wishlist:v1";

type WishlistContextValue = {
  ids: string[];
  ready: boolean;
  error: string;
  toggle: (listingId: string) => Promise<void>;
};

const WishlistContext = createContext<WishlistContextValue | null>(null);

function readLocalIds() {
  const saved = window.localStorage.getItem(STORAGE_KEY);
  if (!saved) return [];
  const parsed: unknown = JSON.parse(saved);
  if (!Array.isArray(parsed) || parsed.some((id) => typeof id !== "string")) {
    throw new Error("Saved places on this device could not be read.");
  }
  return parsed as string[];
}

export function WishlistProvider({ children }: { children: ReactNode }) {
  const [ids, setIds] = useState<string[]>([]);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  const [userId, setUserId] = useState<string | null>(null);
  const idsRef = useRef<string[]>([]);

  const saveLocal = useCallback((next: string[]) => {
    idsRef.current = next;
    setIds(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch (storageError) {
      setError(
        storageError instanceof Error
          ? storageError.message
          : "Saved places could not be stored on this device.",
      );
    }
  }, []);

  const syncUser = useCallback(
    async (nextUserId: string | null) => {
      setUserId(nextUserId);
      if (!nextUserId) {
        setReady(true);
        return;
      }

      const supabase = getSupabase();
      const { data, error: queryError } = await supabase
        .from("wishlist")
        .select("listing_id")
        .eq("user_id", nextUserId);
      if (queryError) throw queryError;

      const remoteIds = (data ?? []).map((row) => row.listing_id);
      const mergedIds = [...new Set([...remoteIds, ...idsRef.current])];
      const pendingIds = mergedIds.filter((id) => !remoteIds.includes(id));
      if (pendingIds.length) {
        const { error: saveError } = await supabase.from("wishlist").upsert(
          pendingIds.map((listingId) => ({
            user_id: nextUserId,
            listing_id: listingId,
          })),
          { onConflict: "user_id,listing_id", ignoreDuplicates: true },
        );
        if (saveError) throw saveError;
      }
      setError("");
      saveLocal(mergedIds);
      setReady(true);
    },
    [saveLocal],
  );

  useEffect(() => {
    let active = true;
    let unsubscribe: (() => void) | undefined;

    const initialize = async () => {
      let localIds: string[] = [];
      try {
        localIds = readLocalIds();
      } catch (storageError) {
        if (active) {
          setError(
            storageError instanceof Error
              ? storageError.message
              : "Saved places on this device could not be read.",
          );
        }
      }
      if (active) {
        idsRef.current = localIds;
        setIds(localIds);
      }
      try {
        const supabase = getSupabase();
        const { data, error: sessionError } = await supabase.auth.getSession();
        if (sessionError) throw sessionError;
        if (active) await syncUser(data.session?.user.id ?? null);
        const { data: authData } = supabase.auth.onAuthStateChange(
          (_event, session) => {
            if (!active) return;
            void syncUser(session?.user.id ?? null).catch((syncError: unknown) => {
              if (active) {
                setError(
                  syncError instanceof Error
                    ? syncError.message
                    : "Saved places could not be synchronized.",
                );
                setReady(true);
              }
            });
          },
        );
        unsubscribe = () => authData.subscription.unsubscribe();
      } catch (loadError) {
        if (active) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : "Saved places could not be loaded.",
          );
          setReady(true);
        }
      }
    };

    void initialize();
    return () => {
      active = false;
      unsubscribe?.();
    };
  }, [syncUser]);

  const toggle = useCallback(
    async (listingId: string) => {
      const isSaved = ids.includes(listingId);
      const next = isSaved
        ? ids.filter((id) => id !== listingId)
        : [listingId, ...ids];
      if (userId) {
        const supabase = getSupabase();
        const result = isSaved
          ? await supabase
              .from("wishlist")
              .delete()
              .eq("user_id", userId)
              .eq("listing_id", listingId)
          : await supabase.from("wishlist").upsert(
              { user_id: userId, listing_id: listingId },
              { onConflict: "user_id,listing_id", ignoreDuplicates: true },
            );
        if (result.error) {
          setError(result.error.message);
          throw new Error(result.error.message);
        }
      }
      setError("");
      saveLocal(next);
    },
    [ids, saveLocal, userId],
  );

  const value = useMemo(
    () => ({ ids, ready, error, toggle }),
    [ids, ready, error, toggle],
  );
  return (
    <WishlistContext.Provider value={value}>
      {children}
    </WishlistContext.Provider>
  );
}

export function useWishlist() {
  const context = useContext(WishlistContext);
  if (!context) {
    throw new Error("useWishlist must be used within WishlistProvider.");
  }
  return context;
}
