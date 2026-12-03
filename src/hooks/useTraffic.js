import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { CONFIG } from '../config';
import { fetchIncidents } from '../services/trafficService';

// Récupère les incidents et les rafraîchit automatiquement toutes les 2 minutes.
export function useTraffic() {
  const [incidents, setIncidents] = useState([]);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [now, setNow] = useState(Date.now());
  const inFlight = useRef(false);

  const refresh = useCallback(async () => {
    if (inFlight.current) return;
    inFlight.current = true;
    setLoading(true);
    try {
      const data = await fetchIncidents(CONFIG.DEFAULT_REGION);
      setIncidents(data);
      setLastUpdated(Date.now());
      setError(null);
    } catch (e) {
      // On garde les anciennes données affichées et on signale l'erreur
      setError(e.message || 'Erreur réseau');
    } finally {
      inFlight.current = false;
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
    const poll = setInterval(refresh, CONFIG.REFRESH_MS);
    const tick = setInterval(() => setNow(Date.now()), 1000);
    // Au retour au premier plan, on rafraîchit tout de suite
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') refresh();
    });
    return () => {
      clearInterval(poll);
      clearInterval(tick);
      sub.remove();
    };
  }, [refresh]);

  const secondsLeft = lastUpdated
    ? Math.max(0, Math.round((lastUpdated + CONFIG.REFRESH_MS - now) / 1000))
    : null;

  return { incidents, lastUpdated, loading, error, secondsLeft, refresh };
}
