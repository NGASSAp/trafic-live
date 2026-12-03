// Configuration centrale de l'application.
// Pour passer du prototype à une vraie API : PROVIDER = 'tomtom' et renseigner TOMTOM_KEY.

export const CONFIG = {
  // Fréquence de mise à jour des données (2 minutes)
  REFRESH_MS: 2 * 60 * 1000,

  // 'mock' = incidents simulés (prototype) | 'tomtom' = vraie API de trafic
  PROVIDER: 'mock',

  // Clé API TomTom (https://developer.tomtom.com) — à ne pas committer en clair
  TOMTOM_KEY: '',

  // Zone affichée par défaut (Paris)
  DEFAULT_REGION: {
    latitude: 48.8566,
    longitude: 2.3522,
    latitudeDelta: 0.14,
    longitudeDelta: 0.14,
  },
};
