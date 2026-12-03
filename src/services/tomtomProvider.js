// Fournisseur RÉEL (TomTom Traffic Incidents) — à activer dans config.js.
// ⚠️ Je n'ai pas pu tester cet appel : vérifie les paramètres et les champs
// dans la doc TomTom (Traffic API > Incident Details) avant de t'y fier.
//
// Limite connue : cette API décrit les incidents mais ne calcule pas de déviation.
// Pour les déviations, il faudra appeler l'API de routage (voir README).

import { CONFIG } from '../config';

// iconCategory TomTom -> notre type
const TYPE_MAP = {
  1: 'accident',
  6: 'jam',
  7: 'closure', // voie fermée
  8: 'closure', // route fermée
  9: 'roadworks',
  14: 'accident', // véhicule en panne
};

function toCoords(geometry) {
  if (!geometry) return [];
  if (geometry.type === 'Point') {
    const [lon, lat] = geometry.coordinates;
    return [{ latitude: lat, longitude: lon }];
  }
  return geometry.coordinates.map(([lon, lat]) => ({ latitude: lat, longitude: lon }));
}

export async function fetchIncidents(region = CONFIG.DEFAULT_REGION) {
  if (!CONFIG.TOMTOM_KEY) {
    throw new Error('Clé TomTom manquante (config.js)');
  }

  const minLat = region.latitude - region.latitudeDelta / 2;
  const maxLat = region.latitude + region.latitudeDelta / 2;
  const minLon = region.longitude - region.longitudeDelta / 2;
  const maxLon = region.longitude + region.longitudeDelta / 2;

  const fields =
    '{incidents{type,geometry{type,coordinates},properties{id,iconCategory,magnitudeOfDelay,events{description},startTime,from,to,delay,roadNumbers}}}';

  const url =
    'https://api.tomtom.com/traffic/services/5/incidentDetails' +
    `?key=${CONFIG.TOMTOM_KEY}` +
    `&bbox=${minLon},${minLat},${maxLon},${maxLat}` +
    `&fields=${encodeURIComponent(fields)}` +
    '&language=fr-FR&timeValidityFilter=present';

  const res = await fetch(url);
  if (!res.ok) throw new Error(`TomTom HTTP ${res.status}`);
  const json = await res.json();

  return (json.incidents || [])
    .map((inc) => {
      const props = inc.properties || {};
      const type = TYPE_MAP[props.iconCategory] || 'accident';
      const segment = toCoords(inc.geometry);
      const severity =
        type === 'closure' ? 3 : Math.min(3, Math.max(1, props.magnitudeOfDelay || 1));
      const road = (props.roadNumbers || []).join(', ');
      const where = [road, props.from && props.to ? `${props.from} → ${props.to}` : props.from]
        .filter(Boolean)
        .join(' · ');
      const description = props.events?.[0]?.description || '';

      return {
        id: String(props.id || Math.random()),
        type,
        severity,
        title: description || type,
        description,
        location: where || description,
        coordinate: segment[Math.floor(segment.length / 2)],
        segment,
        delayMin: Math.round((props.delay || 0) / 60),
        updatedAt: Date.now(),
      };
    })
    .filter((i) => i.coordinate);
}
