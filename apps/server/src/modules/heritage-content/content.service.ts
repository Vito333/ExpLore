import { Injectable } from '@nestjs/common';
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

export interface PoiContent {
  id: string;
  mission: { id: string };
  i18n: { it: { quiz: { id: string; correctIndex: number }[] } };
}

@Injectable()
export class ContentService {
  private readonly dir = process.env.CONTENT_DIR ?? resolve(process.cwd(), '../../content/poi');

  getPoi(id: string): PoiContent | null {
    if (!/^[a-z0-9-]+$/.test(id)) return null; // evita percorsi tipo ../
    try {
      return JSON.parse(readFileSync(join(this.dir, `${id}.json`), 'utf8')) as PoiContent;
    } catch {
      return null;
    }
  }
}
