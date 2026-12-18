import { Injectable } from '@nestjs/common';
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

export interface PoiContent {
  id: string;
  mission: { id: string };
  i18n: { it: { quiz: { id: string; correctIndex: number }[] } };
}

export interface TeamChallenge {
  id: string;
  type: string;
  target: number;
  bonusPoints: number;
  i18n: {
    it: { title: string; description: string };
    en: { title: string; description: string };
  };
}

@Injectable()
export class ContentService {
  private readonly dir = process.env.CONTENT_DIR ?? resolve(process.cwd(), '../../content/poi');
  private readonly challengesPath = resolve(this.dir, '..', 'challenges.json');

  getPoi(id: string): PoiContent | null {
    if (!/^[a-z0-9-]+$/.test(id)) return null; // evita percorsi tipo ../
    try {
      return JSON.parse(readFileSync(join(this.dir, `${id}.json`), 'utf8')) as PoiContent;
    } catch {
      return null;
    }
  }

  getChallenges(): TeamChallenge[] {
    try {
      const data = JSON.parse(readFileSync(this.challengesPath, 'utf8')) as {
        challenges: TeamChallenge[];
      };
      return data.challenges ?? [];
    } catch {
      return [];
    }
  }
}

