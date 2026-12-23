import csv from '../../docs/kuroms_mobs.csv?raw';
import { parseMobsCsv } from '../domain/mobs';

export const MOBS = parseMobsCsv(csv);
