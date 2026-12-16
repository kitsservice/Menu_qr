import { useCallback, useEffect, useState } from 'react';
import { fetchAllMenuData, subscribeToMenuData } from '../services/menuService';
import { DEFAULT_SETTINGS } from '../data/cafeMenuData';

export function useMenuData() {
  const [state, setState] = useState({
    settings: DEFAULT_SETTINGS,
    categories: [],
    items: [],
    mode: 'demo',
    isEmptyDb: false,
    loading: true,
    error: null,
  });

  const applyData = useCallback((data) => {
    setState({
      settings: data.settings,
      categories: data.categories,
      items: data.items,
      mode: data.mode,
      isEmptyDb: Boolean(data.isEmptyDb),
      loading: false,
      error: null,
    });
  }, []);

  const refresh = useCallback(async () => {
    try {
      const data = await fetchAllMenuData();
      applyData(data);
    } catch (err) {
      setState((prev) => ({
        ...prev,
        loading: false,
        error: err?.message || 'Failed to load menu data.',
      }));
    }
  }, [applyData]);

  useEffect(() => {
    let active = true;
    const unsubscribe = subscribeToMenuData({
      onData: (data) => {
        if (active) applyData(data);
      },
      onError: (err) => {
        if (active) {
          setState((prev) => ({
            ...prev,
            loading: false,
            error: err?.message || 'Failed to load menu data.',
          }));
        }
      },
    });
    return () => {
      active = false;
      unsubscribe();
    };
  }, [applyData]);

  return {
    ...state,
    refresh,
  };
}