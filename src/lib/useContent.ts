import { useEffect, useState } from 'react';
import { supabase, supabaseConfigured } from './supabase';
import type { ContentItem, Section } from './types';

interface Options {
  section?: Section;
  limit?: number;
}

/** Loads published content items (newest first). */
export function useContent({ section, limit }: Options = {}) {
  const [items, setItems] = useState<ContentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      if (!supabaseConfigured) {
        setLoading(false);
        return;
      }
      let query = supabase
        .from('content_items')
        .select('*')
        .eq('published', true)
        .order('created_at', { ascending: false });
      if (section) query = query.eq('section', section);
      if (limit) query = query.limit(limit);
      const { data, error } = await query;
      if (cancelled) return;
      if (error) setError(error.message);
      else setItems((data ?? []) as ContentItem[]);
      setLoading(false);
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [section, limit]);

  return { items, loading, error };
}
