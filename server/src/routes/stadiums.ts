import { Router } from 'express';

import { db } from '../db/database.js';
import { StadiumRow, toStadium } from '../types/domain.js';

export const stadiumsRouter = Router();

stadiumsRouter.get('/', (request, response) => {
  const search = String(request.query.search ?? '').trim().toLowerCase();

  const rows = search
    ? db
        .prepare(
          `
          SELECT * FROM stadiums
          WHERE LOWER(name) LIKE @search
          ORDER BY name
        `,
        )
        .all({ search: `%${search}%` })
    : db.prepare('SELECT * FROM stadiums ORDER BY name').all();

  response.json((rows as StadiumRow[]).map(toStadium));
});

stadiumsRouter.get('/:id', (request, response) => {
  const row = db.prepare('SELECT * FROM stadiums WHERE id = ?').get(request.params.id) as
    | StadiumRow
    | undefined;

  if (!row) {
    response.status(404).json({ message: 'Stadium not found' });
    return;
  }

  const matches = db
    .prepare(
      `
      SELECT id, opponent_team AS opponentTeam, match_date AS matchDate, status
      FROM matches
      WHERE stadium_id = ?
      ORDER BY match_date
    `,
    )
    .all(request.params.id);

  response.json({ ...toStadium(row), matches });
});

stadiumsRouter.post('/', (request, response) => {
  const stadium = request.body;

  const result = db
    .prepare(
      `
      INSERT INTO stadiums (name, city, capacity, seat_price)
      VALUES (@name, @city, @capacity, @seatPrice)
    `,
    )
    .run({
      name: stadium.name,
      city: stadium.city,
      capacity: Number(stadium.capacity ?? 0),
      seatPrice: Number(stadium.seatPrice ?? 0),
    });

  const created = db.prepare('SELECT * FROM stadiums WHERE id = ?').get(result.lastInsertRowid) as StadiumRow;
  response.status(201).json(toStadium(created));
});

stadiumsRouter.put('/:id', (request, response) => {
  const stadium = request.body;

  const result = db
    .prepare(
      `
      UPDATE stadiums
      SET name = @name,
          city = @city,
          capacity = @capacity,
          seat_price = @seatPrice
      WHERE id = @id
    `,
    )
    .run({
      id: request.params.id,
      name: stadium.name,
      city: stadium.city,
      capacity: Number(stadium.capacity ?? 0),
      seatPrice: Number(stadium.seatPrice ?? 0),
    });

  if (result.changes === 0) {
    response.status(404).json({ message: 'Stadium not found' });
    return;
  }

  const updated = db.prepare('SELECT * FROM stadiums WHERE id = ?').get(request.params.id) as StadiumRow;
  response.json(toStadium(updated));
});

stadiumsRouter.delete('/:id', (request, response) => {
  const result = db.prepare('DELETE FROM stadiums WHERE id = ?').run(request.params.id);

  if (result.changes === 0) {
    response.status(404).json({ message: 'Stadium not found' });
    return;
  }

  response.status(204).send();
});
