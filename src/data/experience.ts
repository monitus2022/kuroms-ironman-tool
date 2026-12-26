import raw from '../../data/experience.csv?raw';
import { parseExperienceCsv } from '../domain/experience';

export const EXPERIENCE_TABLE = parseExperienceCsv(raw);
