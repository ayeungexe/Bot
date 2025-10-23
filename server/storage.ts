import { SurveyRun } from '@shared/schema';

export interface IStorage {
  // Survey runs
  getSurveyRuns(): Promise<SurveyRun[]>;
  getSurveyRun(id: string): Promise<SurveyRun | undefined>;
  createSurveyRun(run: SurveyRun): Promise<SurveyRun>;
  updateSurveyRun(id: string, updates: Partial<SurveyRun>): Promise<SurveyRun>;
}

export class MemStorage implements IStorage {
  private surveyRuns: Map<string, SurveyRun> = new Map();

  async getSurveyRuns(): Promise<SurveyRun[]> {
    return Array.from(this.surveyRuns.values());
  }

  async getSurveyRun(id: string): Promise<SurveyRun | undefined> {
    return this.surveyRuns.get(id);
  }

  async createSurveyRun(run: SurveyRun): Promise<SurveyRun> {
    this.surveyRuns.set(run.id, run);
    return run;
  }

  async updateSurveyRun(id: string, updates: Partial<SurveyRun>): Promise<SurveyRun> {
    const existing = this.surveyRuns.get(id);
    if (!existing) {
      throw new Error('Survey run not found');
    }
    const updated = { ...existing, ...updates };
    this.surveyRuns.set(id, updated);
    return updated;
  }
}

export const storage = new MemStorage();
