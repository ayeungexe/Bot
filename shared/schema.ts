import { z } from 'zod';

// Survey run tracking
export const SurveyRun = z.object({
  id: z.string(),
  status: z.enum(['running', 'completed', 'failed']),
  surveysCompleted: z.number(),
  currentStep: z.string(),
  screenshot: z.string().optional(),
  startedAt: z.string(),
  completedAt: z.string().optional(),
  error: z.string().optional(),
});

export type SurveyRun = z.infer<typeof SurveyRun>;

// Bot progress update
export const BotProgress = z.object({
  runId: z.string(),
  message: z.string(),
  screenshot: z.string().optional(),
  surveysCompleted: z.number(),
  timestamp: z.string(),
});

export type BotProgress = z.infer<typeof BotProgress>;
