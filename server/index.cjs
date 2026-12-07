const { createServer } = require('node:http');
const { randomUUID } = require('node:crypto');
const { mkdirSync, readFileSync, renameSync, writeFileSync } = require('node:fs');
const { dirname, resolve } = require('node:path');
const { TYPE_META } = require('../src/theme.js');

const file = resolve(process.env.TRAFFIC_DATA_FILE || 'data/incidents.json');
const port = Number(process.env.PORT || 3001);

function activeIncidents(now) {
  try {
    return JSON.parse(readFileSync(file, 'utf8')).filter((item) => item.expiresAt > now);
  } catch (error) {
    if (error.code === 'ENOENT') return [];
    throw error;
  }
}

function reply(response, status, data) {
  response.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  response.end(JSON.stringify(data));
}

createServer(async (request, response) => {
  try {
    if (request.url !== '/incidents') return reply(response, 404, { error: 'Page introuvable.' });
    if (request.method === 'GET') return reply(response, 200, activeIncidents(Date.now()));
    if (request.method !== 'POST') return reply(response, 405, { error: 'Méthode non autorisée.' });

    const chunks = [];
    let size = 0;
    for await (const chunk of request) {
      size += chunk.length;
      if (size <= 4096) chunks.push(chunk);
    }
    if (size > 4096) return reply(response, 413, { error: 'Signalement trop volumineux.' });

    let report;
    try {
      report = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    } catch {
      return reply(response, 400, { error: 'Signalement illisible.' });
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
    };
    mkdirSync(dirname(file), { recursive: true });
    const temporary = file + '.tmp';
    writeFileSync(temporary, JSON.stringify([incident, ...activeIncidents(now)]));
    renameSync(temporary, file);
    reply(response, 201, incident);
  } catch (error) {
    console.error(error);
    reply(response, 500, { error: 'Serveur de signalements indisponible.' });
  }
}).listen(port, '0.0.0.0', () => console.log('Serveur de signalements sur le port ' + port));
