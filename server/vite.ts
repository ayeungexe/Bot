import { type Express } from 'express';
import { createServer as createViteServer, type ViteDevServer } from 'vite';
import type { Server } from 'http';

export async function setupVite(app: Express, server: Server) {
  console.log('Setting up Vite...');
  console.log('NODE_ENV:', process.env.NODE_ENV);
  
  if (process.env.NODE_ENV === 'production') {
    console.log('Production mode - serving static files');
    // In production, serve the built files
    const express = await import('express');
    app.use(express.static('./dist/public'));
  } else {
    console.log('Development mode - starting Vite dev server');
    try {
      // In development, use Vite's dev server
      const vite: ViteDevServer = await createViteServer({
        server: { middlewareMode: true, hmr: { server } },
        appType: 'spa',
      });
      console.log('Vite dev server created successfully');
      app.use(vite.middlewares);
      console.log('Vite middlewares registered');
    } catch (error) {
      console.error('Error setting up Vite:', error);
      throw error;
    }
  }
}
