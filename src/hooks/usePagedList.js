import { useState, useRef, useCallback, useEffect } from 'react';

export const usePagedList = (fetchPage, deps, { pageSize = 20, enabled = true } = {}) => {
  const [state, setState] = useState({ items: [], loading: true, loadingMore: false, refreshing: false });
  const cursor = useRef({ offset: 0, hasMore: true, request: 0, busy: false });
  const fetchRef = useRef(fetchPage);
  fetchRef.current = fetchPage;

  const load = useCallback(async (reset, refreshing = false) => {
    const c = cursor.current;
    if (!reset && (!c.hasMore || c.busy)) return;
    const request = ++c.request;
    const offset = reset ? 0 : c.offset;
    c.busy = true;
    setState((s) => ({ ...s, loading: reset && !s.items.length, loadingMore: !reset, refreshing }));
    let page = [];
    let failed = false;
    try { page = (await fetchRef.current(offset, pageSize)) || []; } catch { failed = true; }
    if (request !== c.request) return;
    c.busy = false;
    c.offset = offset + page.length;
    c.hasMore = !failed && page.length >= pageSize;
    setState((s) => ({ items: reset ? page : [...s.items, ...page], loading: false, loadingMore: false, refreshing: false }));
  }, [pageSize]);

  useEffect(() => { if (enabled) load(true); }, [enabled, load, ...deps]);

  return {
    ...state,
    hasMore: cursor.current.hasMore,
    loadMore: useCallback(() => load(false), [load]),
    refresh: useCallback(() => load(true, true), [load]),
  };
};
