import { CONFIG } from '../config';

async function request(options) {
  if (!CONFIG.API_URL) throw new Error('Adresse du serveur de signalements manquante.');
  const response = await fetch(CONFIG.API_URL.replace(/\/+$/, '') + '/incidents', options);
  const data = await response.json();
  if (!response.ok) throw new Error(data.error);
  return data;
}

export function fetchIncidents() {
  return request();
}

export function publishIncident(report) {
  return request({
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(report),
  });
}
