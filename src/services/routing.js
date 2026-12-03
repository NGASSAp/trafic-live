// Calculs géométriques : quels incidents se trouvent sur mon trajet ?

const R = 6371000; // rayon de la Terre en mètres
const toRad = (d) => (d * Math.PI) / 180;

// Distance (m) entre un point et un segment [a, b], projection locale
function distPointToSegment(pt, a, b) {
  const lat0 = toRad(pt.latitude);
  const proj = (c) => ({
    x: R * toRad(c.longitude) * Math.cos(lat0),
    y: R * toRad(c.latitude),
  });
  const P = proj(pt);
  const A = proj(a);
  const B = proj(b);
  const dx = B.x - A.x;
  const dy = B.y - A.y;
  const len2 = dx * dx + dy * dy;
  let t = len2 === 0 ? 0 : ((P.x - A.x) * dx + (P.y - A.y) * dy) / len2;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(P.x - (A.x + t * dx), P.y - (A.y + t * dy));
}

function distToPolyline(pt, line) {
  let min = Infinity;
  for (let i = 0; i < line.length - 1; i++) {
    min = Math.min(min, distPointToSegment(pt, line[i], line[i + 1]));
  }
  return min;
}

// Renvoie les incidents dont le tronçon passe à moins de `thresholdM` mètres du trajet
export function incidentsOnRoute(route, incidents, thresholdM = 120) {
  return incidents.filter((inc) => {
    const pts = inc.segment && inc.segment.length ? inc.segment : [inc.coordinate];
    return pts.some((pt) => distToPolyline(pt, route) <= thresholdM);
  });
}
