import { useState, useCallback } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { pointsAPI } from '../services/api';
import { MONETIZATION_ENABLED } from '../utils/features';

/**
 * Text for the "Uses N points" hint under a create/start button, driven by the
 * server's configured costs. Returns null until loaded (or when the action is free).
 */
const useServerCostHint = (action, verb) => {
  const [summary, setSummary] = useState(null);

  useFocusEffect(useCallback(() => {
    let alive = true;
    pointsAPI.get()
      .then((r) => { if (alive) setSummary(r.data); })
      .catch(() => {});
    return () => { alive = false; };
  }, []));

  const cost = summary?.costs?.[action];
  if (cost == null || cost <= 0) return null;
  if (summary?.subscription?.waives_costs) return `Included in your ${summary.subscription.plan_name}`;
  return `Uses ${cost} points to ${verb}`;
};

export const useCostHint = MONETIZATION_ENABLED ? useServerCostHint : () => null;
