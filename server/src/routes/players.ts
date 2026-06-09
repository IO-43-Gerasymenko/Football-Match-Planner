import { Router } from 'express';

import { db } from '../db/database.js';
import { PlayerRow, toPlayer } from '../types/domain.js';

export const playersRouter = Router();

playersRouter.get('/', (request, response) => {
  const search = String(request.query.search ?? '').trim().toLowerCase();

  const rows = search
    ? db
        .prepare(
          `
          SELECT * FROM players
          WHERE LOWER(first_name) LIKE @search OR LOWER(last_name) LIKE @search
          ORDER BY last_name, first_name
        `,
        )
        .all({ search: `%${search}%` })
    : db.prepare('SELECT * FROM players ORDER BY last_name, first_name').all();

  response.json((rows as PlayerRow[]).map(toPlayer));
});

playersRouter.get('/:id', (request, response) => {
  const row = db.prepare('SELECT * FROM players WHERE id = ?').get(request.params.id) as
    | PlayerRow
    | undefined;

  if (!row) {
    response.status(404).json({ message: 'Player not found' });
    return;
  }

  response.json(toPlayer(row));
});

playersRouter.post('/', (request, response) => {
  const player = request.body;

  const result = db
    .prepare(
      `
      INSERT INTO players (first_name, last_name, birth_date, position, player_status, health_status, salary)
      VALUES (@firstName, @lastName, @birthDate, @position, @playerStatus, @healthStatus, @salary)
    `,
    )
    .run({
      firstName: player.firstName,
      lastName: player.lastName,
      birthDate: player.birthDate,
      position: player.position,
      playerStatus: player.playerStatus,
      healthStatus: player.healthStatus,
      salary: Number(player.salary ?? 0),
    });

  const created = db.prepare('SELECT * FROM players WHERE id = ?').get(result.lastInsertRowid) as PlayerRow;
  response.status(201).json(toPlayer(created));
});

playersRouter.put('/:id', (request, response) => {
  const player = request.body;

  const result = db
    .prepare(
      `
      UPDATE players
      SET first_name = @firstName,
          last_name = @lastName,
          birth_date = @birthDate,
          position = @position,
          player_status = @playerStatus,
          health_status = @healthStatus,
          salary = @salary
      WHERE id = @id
    `,
    )
    .run({
      id: request.params.id,
      firstName: player.firstName,
      lastName: player.lastName,
      birthDate: player.birthDate,
      position: player.position,
      playerStatus: player.playerStatus,
      healthStatus: player.healthStatus,
      salary: Number(player.salary ?? 0),
    });

  if (result.changes === 0) {
    response.status(404).json({ message: 'Player not found' });
    return;
  }

  const updated = db.prepare('SELECT * FROM players WHERE id = ?').get(request.params.id) as PlayerRow;
  response.json(toPlayer(updated));
});

playersRouter.delete('/:id', (request, response) => {
  const result = db.prepare('DELETE FROM players WHERE id = ?').run(request.params.id);

  if (result.changes === 0) {
    response.status(404).json({ message: 'Player not found' });
    return;
  }

  response.status(204).send();
});
