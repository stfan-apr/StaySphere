import express from 'express';
import { createApp } from './app.js';

const PORT = Number(process.env.PORT ?? 4000);
const app: express.Express = createApp();

if (!process.env.VERCEL) {
  app.listen(PORT, () => {
    console.log(`StaySphere API server listening on http://localhost:${PORT}`);
  });
}

export default app;
