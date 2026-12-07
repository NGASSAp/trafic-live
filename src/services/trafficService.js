import { CONFIG } from '../config';

async function request(path, options) {
  if (!CONFIG.API_URL) throw new Error('Adresse du serveur de signalements manquante.');
  const response = await fetch(CONFIG.API_URL.replace(/\/+$/, '') + path, options);
  const data = await response.json();
  if (!response.ok) throw new Error(data.error);
  return data;
}

export function fetchIncidents() {
  return request('/incidents');
}

export function publishIncident(report) {
  return request('/incidents', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(report),
  });
}

export function resolveIncident(id, photo) {
  return request('/incidents/' + encodeURIComponent(id) + '/resolve', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ photo }),
  });
}
