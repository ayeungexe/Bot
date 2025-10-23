import express from 'express';
import { WebSocketServer } from 'ws';
import { createServer } from 'http';
import { router } from './routes';
import { setupVite } from './vite';
import { runBot } from './bots/surveyJunkieBot';
import { storage } from './storage';
import type { SurveyRun } from '@shared/schema';

const app = express();
const server = createServer(app);

// Create WebSocket server on a specific path to avoid conflicts with Vite's HMR
const wss = new WebSocketServer({ 
  noServer: true 
});

// Handle WebSocket upgrade on specific path
server.on('upgrade', (request, socket, head) => {
  const pathname = new URL(request.url || '', `http://${request.headers.host}`).pathname;
  
  // Only handle our custom WebSocket path
  if (pathname === '/bot-ws') {
    wss.handleUpgrade(request, socket, head, (ws) => {
      wss.emit('connection', ws, request);
    });
  }
  // Let Vite handle other WebSocket connections (HMR)
});

app.use(express.json());

// Global WebSocket clients
export const wsClients = new Set<any>();

wss.on('connection', (ws) => {
  console.log('Bot WebSocket client connected');
  wsClients.add(ws);

  ws.on('message', async (message) => {
    try {
      const data = JSON.parse(message.toString());
      
      if (data.type === 'start_bot') {
        console.log('Starting bot with config:', data.config);
        
        // Create a survey run
        const run: SurveyRun = {
          id: Date.now().toString(),
          status: 'running',
          surveysCompleted: 0,
          currentStep: 'Initializing...',
          startedAt: new Date().toISOString(),
        };
        
        await storage.createSurveyRun(run);
        
        // Broadcast to all clients
        broadcastToClients({ type: 'run_created', run });
        
        // Run the bot in background
        runBotWithUpdates(run.id, data.config).catch(console.error);
      }
    } catch (error) {
      console.error('WebSocket message error:', error);
    }
  });

  ws.on('close', () => {
    console.log('Bot WebSocket client disconnected');
    wsClients.delete(ws);
  });
});

export function broadcastToClients(data: any) {
  const message = JSON.stringify(data);
  wsClients.forEach((client) => {
    if (client.readyState === 1) { // OPEN
      client.send(message);
    }
  });
}

async function runBotWithUpdates(runId: string, config: any) {
  try {
    const email = config.email || process.env.SURVEYJUNKIE_EMAIL;
    const password = config.password || process.env.SURVEYJUNKIE_PASSWORD;
    const targetSurveys = config.targetSurveys || 10;
    
    let surveysCompleted = 0;
    
    // Update progress
    const updateProgress = async (message: string, screenshot?: string) => {
      await storage.updateSurveyRun(runId, {
        currentStep: message,
        screenshot,
        surveysCompleted,
      });
      
      const run = await storage.getSurveyRun(runId);
      broadcastToClients({ type: 'progress', run });
    };
    
    await updateProgress('Starting bot...');
    
    // Run surveys in a loop
    for (let i = 0; i < targetSurveys; i++) {
      await updateProgress(`Starting survey ${i + 1} of ${targetSurveys}...`);
      
      try {
        // Run the bot for one survey
        await runBot({
          email,
          password,
          headless: true,
          maxSteps: 50,
        });
        
        surveysCompleted++;
        await updateProgress(`Completed survey ${surveysCompleted} of ${targetSurveys}`);
        
        // Wait a bit between surveys to avoid rate limiting
        if (surveysCompleted < targetSurveys) {
          await updateProgress(`Waiting before next survey...`);
          await new Promise(resolve => setTimeout(resolve, 5000));
        }
      } catch (error: any) {
        console.error(`Error in survey ${i + 1}:`, error);
        await updateProgress(`Error in survey ${i + 1}: ${error.message}`);
        
        // Continue to next survey if possible
        if (error.message.includes('No surveys available')) {
          break; // Stop if no surveys available
        }
      }
    }
    
    // Mark as completed
    await storage.updateSurveyRun(runId, {
      status: 'completed',
      completedAt: new Date().toISOString(),
      surveysCompleted,
    });
    
    const finalRun = await storage.getSurveyRun(runId);
    broadcastToClients({ type: 'run_completed', run: finalRun });
    
  } catch (error: any) {
    console.error('Bot error:', error);
    await storage.updateSurveyRun(runId, {
      status: 'failed',
      error: error.message,
      completedAt: new Date().toISOString(),
    });
    
    const run = await storage.getSurveyRun(runId);
    broadcastToClients({ type: 'run_failed', run });
  }
}

const PORT = 5000;

async function start() {
  // Add API routes first (before Vite catch-all)
  app.use(router);
  
  // Setup Vite last (this will handle all non-API requests and its own WebSocket for HMR)
  await setupVite(app, server);
  
  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
    console.log(`Bot WebSocket available on ws://0.0.0.0:${PORT}/bot-ws`);
  });
}

start();
