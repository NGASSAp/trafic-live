const { createServer } = require('node:http');
const { randomUUID } = require('node:crypto');
const { mkdirSync, readFileSync, renameSync, writeFileSync } = require('node:fs');
const { dirname, resolve } = require('node:path');
const { TYPE_META } = require('../src/theme.js');
const { matchesIncident } = require('./incidentPhoto.cjs');

const file = resolve(process.env.TRAFFIC_DATA_FILE || 'data/incidents.json');
const port = Number(process.env.PORT || 3001);
const maxPhotoLength = 6 * 1024 * 1024;
const maxBodyBytes = maxPhotoLength + 4096;

function readIncidents() {
  try {
    return JSON.parse(readFileSync(file, 'utf8'));
  } catch (error) {
    if (error.code === 'ENOENT') return [];
    throw error;
  }
}

function saveIncidents(incidents) {
  mkdirSync(dirname(file), { recursive: true });
  const temporary = file + '.tmp';
  writeFileSync(temporary, JSON.stringify(incidents));
  renameSync(temporary, file);
}

function isActive(incident, now) {
  return !incident.removedAt && incident.expiresAt > now;
}

function publicIncident({ photo, removalPhoto, removedAt, ...incident }) {
  return incident;
}

function validPhoto(photo) {
  if (typeof photo !== 'string' || photo.length > maxPhotoLength || photo.length % 4 !== 0 ||
      !/^[A-Za-z0-9+/]+={0,2}$/.test(photo)) return false;
  const jpeg = Buffer.from(photo, 'base64');
  return jpeg.length > 4 && jpeg[0] === 0xff && jpeg[1] === 0xd8 && jpeg[2] === 0xff &&
    jpeg[jpeg.length - 2] === 0xff && jpeg[jpeg.length - 1] === 0xd9;
}

function reply(response, status, data) {
  response.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  response.end(JSON.stringify(data));
}

createServer(async (request, response) => {
  try {
    const removal = /^\/incidents\/([a-f0-9-]{36})\/resolve$/.exec(request.url);
    if (request.url !== '/incidents' && !removal) {
      return reply(response, 404, { error: 'Page introuvable.' });
    }
    if (request.method === 'GET' && !removal) {
      const now = Date.now();
      return reply(response, 200, readIncidents().filter((item) => isActive(item, now)).map(publicIncident));
    }
    if (request.method !== 'POST') return reply(response, 405, { error: 'Méthode non autorisée.' });

    const chunks = [];
    let size = 0;
    for await (const chunk of request) {
      size += chunk.length;
      if (size <= maxBodyBytes) chunks.push(chunk);
    }
    if (size > maxBodyBytes) return reply(response, 413, { error: 'Photo trop volumineuse.' });

    let report;
    try {
      report = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    } catch {
      return reply(response, 400, { error: 'Signalement illisible.' });
    }
    const { photo } = report ?? {};
    if (!validPhoto(photo)) return reply(response, 400, { error: 'Une photo JPEG valide est obligatoire.' });

    if (removal) {
      const now = Date.now();
      const incidents = readIncidents();
      const incident = incidents.find((item) => item.id === removal[1]);
      if (!incident) return reply(response, 404, { error: 'Signalement introuvable.' });
      if (isActive(incident, now)) {
        incident.removedAt = now;
        incident.removalPhoto = photo;
        saveIncidents(incidents);
      }
      return reply(response, 200, { id: incident.id });
    }

    const { type, location, coordinate, resolutionMin } = report ?? {};
    const { latitude, longitude } = coordinate ?? {};
    if (typeof type !== 'string' || !Object.hasOwn(TYPE_META, type) ||
        typeof location !== 'string' || !location.trim() || location.trim().length > 120 ||
        !Number.isFinite(latitude) || !Number.isFinite(longitude) ||
        Math.abs(latitude) > 90 || Math.abs(longitude) > 180 ||
        !Number.isInteger(resolutionMin) || resolutionMin < 1 || resolutionMin > 10080) {
      return reply(response, 400, { error: 'Vérifiez le type, la route, le lieu et la durée du signalement.' });
    }

    let matches;
    try {
      matches = await matchesIncident(photo, type);
    } catch (error) {
      console.error('Vérification photo indisponible', error.message);
      return reply(response, 503, { error: 'La vérification photo est indisponible. Réessayez plus tard.' });
    }
    if (!matches) {
      return reply(response, 422, {
        error: 'La photo ne montre pas clairement le type d’incident choisi. Reprenez une photo ou corrigez le type.',
      });
    }

    const now = Date.now();
    const incident = {
      id: randomUUID(),
      type,
      location: location.trim(),
      coordinate: { latitude, longitude },
      segment: [],
      severity: type === 'closure' ? 3 : 2,
      resolutionMin,
      expiresAt: now + resolutionMin * 60_000,
      photo,
    };
    saveIncidents([incident, ...readIncidents()]);
    reply(response, 201, publicIncident(incident));
  } catch (error) {
    console.error(error);
    reply(response, 500, { error: 'Serveur de signalements indisponible.' });
  }
}).listen(port, '0.0.0.0', () => console.log('Serveur de signalements sur le port ' + port));
