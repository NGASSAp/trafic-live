// Fournisseur SIMULÉ pour le prototype.
// Les incidents apparaissent, disparaissent et changent de gravité à chaque
// "tranche" de 2 minutes, de façon déterministe (pas de vrai trafic ici).
//
// Format d'un incident (le même que celui renvoyé par les vraies API après normalisation) :
// {
//   id, type: 'jam' | 'closure' | 'accident' | 'roadworks',
//   severity: 1..3, title, description, location,
//   coordinate: {latitude, longitude},   // point d'affichage du marqueur
//   segment: [{latitude, longitude}, …], // tronçon touché
//   detour?: [{latitude, longitude}, …], // déviation proposée
//   detourLabel?: string,
//   delayMin: number, updatedAt: number
// }

import { CONFIG } from '../config';

const p = (latitude, longitude) => ({ latitude, longitude });

const TEMPLATES = [
  {
    id: 'grande-armee',
    type: 'jam',
    alwaysOn: true,
    title: 'Embouteillage',
    location: 'Avenue de la Grande Armée, vers Porte Maillot',
    segment: [p(48.8745, 2.2925), p(48.876, 2.288), p(48.8775, 2.284)],
    detour: [p(48.8745, 2.2925), p(48.88, 2.29), p(48.8815, 2.285), p(48.8775, 2.284)],
    detourLabel: "via l'avenue de Wagram puis boulevard Gouvion-Saint-Cyr",
  },
  {
    id: 'opera',
    type: 'closure',
    title: 'Route bloquée',
    location: "Boulevard des Capucines, près de l'Opéra",
    segment: [p(48.871, 2.335), p(48.8709, 2.3316)],
    detour: [p(48.871, 2.335), p(48.869, 2.334), p(48.8688, 2.33), p(48.8709, 2.3316)],
    detourLabel: 'via la rue de la Paix',
  },
  {
    id: 'peripherique-bagnolet',
    type: 'jam',
    title: 'Embouteillage',
    location: 'Périphérique est, Porte de Bagnolet',
    segment: [p(48.8625, 2.4125), p(48.8645, 2.4097), p(48.8668, 2.4068)],
  },
  {
    id: 'porte-orleans',
    type: 'accident',
    title: 'Accident',
    location: "Porte d'Orléans, voie de gauche",
    segment: [p(48.8231, 2.3256), p(48.8248, 2.3262)],
  },
  {
    id: 'saint-germain',
    type: 'roadworks',
    title: 'Travaux',
    location: 'Boulevard Saint-Germain, carrefour Odéon',
    segment: [p(48.8512, 2.3391), p(48.8517, 2.3425)],
  },
  {
    id: 'porte-champerret',
    type: 'jam',
    title: 'Embouteillage',
    location: 'Périphérique ouest, Porte de Champerret',
    segment: [p(48.886, 2.2923), p(48.8885, 2.2865), p(48.8902, 2.2812)],
  },
];

// Petit générateur pseudo-aléatoire déterministe
function rnd(seed) {
  const x = Math.sin(seed * 12.9898) * 43758.5453;
  return x - Math.floor(x);
}

export async function fetchIncidents() {
  // Simule la latence réseau
  await new Promise((r) => setTimeout(r, 400));

  const slot = Math.floor(Date.now() / CONFIG.REFRESH_MS);
  const now = Date.now();

  return TEMPLATES.flatMap((t, i) => {
    const active = t.alwaysOn || rnd(slot * 7 + i * 13) > 0.3;
    if (!active) return [];

    const severity =
      t.type === 'closure' ? 3 : 1 + Math.floor(rnd(slot * 3 + i * 5) * 3);
    const delayMin =
      t.type === 'closure' ? 8 : t.type === 'roadworks' ? 3 : severity * 4;

    return [
      {
        id: t.id,
        type: t.type,
        severity,
        title: t.title,
        description: t.location,
        location: t.location,
        coordinate: t.segment[Math.floor(t.segment.length / 2)],
        segment: t.segment,
        detour: t.detour,
        detourLabel: t.detourLabel,
        delayMin,
        updatedAt: now,
      },
    ];
  });
}
