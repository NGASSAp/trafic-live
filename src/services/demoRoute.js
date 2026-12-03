// Trajet de démonstration (prototype). Avec une vraie API, il sera calculé
// par un service de routage à partir d'un départ et d'une arrivée.

const p = (latitude, longitude) => ({ latitude, longitude });

export const DEMO_ROUTE = {
  name: 'République → La Défense',
  coordinates: [
    p(48.8675, 2.3637),
    p(48.8718, 2.348),
    p(48.871, 2.335),
    p(48.8709, 2.3316),
    p(48.8738, 2.295),
    p(48.8745, 2.2925),
    p(48.876, 2.288),
    p(48.8775, 2.284),
    p(48.878, 2.283),
    p(48.886, 2.26),
    p(48.8919, 2.2362),
  ],
};
