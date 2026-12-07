import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { CONFIG } from '../config';
import { fetchIncidents, publishIncident } from '../services/trafficService';

// Récupère les incidents et les rafraîchit automatiquement toutes les 2 minutes.
export function useTraffic() {
  const [reports, setIncidents] = useState([]);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [now, setNow] = useState(Date.now());
  const inFlight = useRef(false);
  const publishedDuringRefresh = useRef([]);

  const refresh = useCallback(async () => {
    if (inFlight.current) return;
    inFlight.current = true;
    publishedDuringRefresh.current = [];
    setLoading(true);
    try {
      const data = await fetchIncidents();
      const receivedIds = new Set(data.map((item) => item.id));
      const recent = publishedDuringRefresh.current.filter((item) => !receivedIds.has(item.id));
      setIncidents([...recent, ...data]);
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

  async function submitReport(report) {
    const incident = await publishIncident(report);
    if (inFlight.current) publishedDuringRefresh.current.push(incident);
    setIncidents((current) => [incident, ...current.filter((item) => item.id !== incident.id)]);
    setError(null);
    return incident;
  }

  const incidents = reports.filter((item) => item.expiresAt > now);
  const secondsLeft = lastUpdated
    ? Math.max(0, Math.round((lastUpdated + CONFIG.REFRESH_MS - now) / 1000))
    : null;

  return { incidents, lastUpdated, loading, error, secondsLeft, refresh, submitReport };
}
