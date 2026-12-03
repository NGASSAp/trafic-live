// Point d'entrée unique : le reste de l'appli ne sait pas d'où viennent les données.
import { CONFIG } from '../config';
import * as mock from './mockProvider';
import * as tomtom from './tomtomProvider';

export async function fetchIncidents(region) {
  if (CONFIG.PROVIDER === 'tomtom') return tomtom.fetchIncidents(region);
  return mock.fetchIncidents(region);
}
