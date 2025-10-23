import { Router } from 'express';
import { storage } from './storage';
import { SurveyRun } from '@shared/schema';

export const router = Router();

// Get all survey runs
router.get('/api/survey-runs', async (req, res) => {
  const runs = await storage.getSurveyRuns();
  res.json(runs);
});

// Get a specific survey run
router.get('/api/survey-runs/:id', async (req, res) => {
  const run = await storage.getSurveyRun(req.params.id);
  if (!run) {
    return res.status(404).json({ error: 'Survey run not found' });
  }
  res.json(run);
});

// Create a new survey run
router.post('/api/survey-runs', async (req, res) => {
  const run: SurveyRun = {
    id: Date.now().toString(),
    status: 'running',
    surveysCompleted: 0,
    currentStep: 'Starting...',
    startedAt: new Date().toISOString(),
    ...req.body,
  };
  const created = await storage.createSurveyRun(run);
  res.json(created);
});
