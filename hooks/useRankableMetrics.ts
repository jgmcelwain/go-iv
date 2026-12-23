import { RANKABLE_METRICS } from '../data/stat';
import { useSettings } from './useSettings';

const WITH_SCP = RANKABLE_METRICS.map((metric) =>
  metric.key === 'product' ? { ...metric, name: 'SCP' } : metric,
);

// SCP ranks spreads exactly like the stat product, so only the name changes.
export function useRankableMetrics() {
  const { settings } = useSettings();
  return settings.showSCP ? WITH_SCP : RANKABLE_METRICS;
}
