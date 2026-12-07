// Couleurs et icônes partagées par la carte et les listes.

export const SEVERITY_COLORS = {
  1: '#F5B700', // ralentissement
  2: '#F57C00', // dense
  3: '#D32F2F', // bouchon / bloqué
};

export const CLOSURE_COLOR = '#B71C1C';
export const DETOUR_COLOR = '#2E7D32';
export const ROUTE_COLOR = '#1E88E5';

export const TYPE_META = {
  jam: { icon: '🚗', label: 'Embouteillage' },
  closure: { icon: '⛔', label: 'Route bloquée' },
  accident: { icon: '💥', label: 'Accident' },
  roadworks: { icon: '🚧', label: 'Travaux' },
  other: { icon: '⚠️', label: 'Autre incident' },
};

export function severityLabel(severity) {
  if (severity >= 3) return 'Très ralenti';
  if (severity === 2) return 'Ralenti';
  return 'Léger ralentissement';
}
