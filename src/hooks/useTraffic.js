import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { CONFIG } from '../config';
import { fetchIncidents, publishIncident, resolveIncident } from '../services/trafficService';

// Récupère les incidents et les rafraîchit automatiquement toutes les 2 minutes.
export function useTraffic() {
  const [reports, setIncidents] = useState([]);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [now, setNow] = useState(Date.now());
  const inFlight = useRef(false);
  const changesDuringRefresh = useRef(new Map());

  const refresh = useCallback(async () => {
    if (inFlight.current) return;
    inFlight.current = true;
    changesDuringRefresh.current.clear();
    setLoading(true);
    try {
      const data = await fetchIncidents();
      const changes = changesDuringRefresh.current;
      const recent = [...changes.values()].filter(Boolean);
      setIncidents([...recent, ...data.filter((item) => !changes.has(item.id))]);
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
    if (inFlight.current) changesDuringRefresh.current.set(incident.id, incident);
    setIncidents((current) => [incident, ...current.filter((item) => item.id !== incident.id)]);
    setError(null);
    return incident;
  }

  async function removeReport(id, photo) {
    await resolveIncident(id, photo);
    if (inFlight.current) changesDuringRefresh.current.set(id, null);
    setIncidents((current) => current.filter((item) => item.id !== id));
  }

  const incidents = reports.filter((item) => item.expiresAt > now);
  const secondsLeft = lastUpdated
    ? Math.max(0, Math.round((lastUpdated + CONFIG.REFRESH_MS - now) / 1000))
    : null;

  return { incidents, lastUpdated, loading, error, secondsLeft, refresh, submitReport, removeReport };
}
