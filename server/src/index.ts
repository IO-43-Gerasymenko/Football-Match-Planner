import cors from 'cors';
import express from 'express';

import { migrateDatabase } from './db/database.js';
import { seedDatabase } from './db/seed.js';
import { matchesRouter } from './routes/matches.js';
import { playersRouter } from './routes/players.js';
import { stadiumsRouter } from './routes/stadiums.js';

const app = express();
const port = Number(process.env.PORT ?? 4000);

migrateDatabase();
seedDatabase();

app.use(cors());
app.use(express.json());

app.get('/api/health', (_request, response) => {
  response.json({
    status: 'ok',
    service: 'Football Match Planner API',
  });
});

app.use('/api/players', playersRouter);
app.use('/api/stadiums', stadiumsRouter);
app.use('/api/matches', matchesRouter);

app.listen(port, () => {
  console.log(`API server is running on http://localhost:${port}`);
});
