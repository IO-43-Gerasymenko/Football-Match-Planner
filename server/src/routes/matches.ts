import { Router } from 'express';

import { db } from '../db/database.js';
import { MatchRow, PlayerRow, toMatch, toPlayer } from '../types/domain.js';

export const matchesRouter = Router();

function matchSelectSql(where = '') {
  return `
    SELECT matches.*,
           stadiums.name AS stadium_name,
           stadiums.city AS stadium_city,
           stadiums.capacity,
           stadiums.seat_price
    FROM matches
    LEFT JOIN stadiums ON stadiums.id = matches.stadium_id
    ${where}
  `;
}

function normalizeStatus(ourScore: unknown, opponentScore: unknown, fallback: string) {
  if (ourScore === null || opponentScore === null || ourScore === undefined || opponentScore === undefined) {
    return fallback || 'scheduled';
  }

  const our = Number(ourScore);
  const opponent = Number(opponentScore);

  if (our > opponent) return 'won';
  if (our < opponent) return 'lost';
  return 'draw';
}

function getMatchWithPlayers(id: string | number) {
  const row = db.prepare(`${matchSelectSql('WHERE matches.id = ?')}`).get(id) as MatchRow | undefined;

  if (!row) {
    return null;
  }

  const players = db
    .prepare(
      `
      SELECT players.*
      FROM players
      INNER JOIN match_players ON match_players.player_id = players.id
      WHERE match_players.match_id = ?
      ORDER BY players.last_name, players.first_name
    `,
    )
    .all(id) as PlayerRow[];

  return {
    ...toMatch(row),
    players: players.map(toPlayer),
  };
}

matchesRouter.get('/', (request, response) => {
  const status = String(request.query.status ?? '').trim();
  const search = String(request.query.search ?? '').trim().toLowerCase();
  const sort = String(request.query.sort ?? 'date');

  const clauses: string[] = [];
  const params: Record<string, string> = {};

  if (status) {
    clauses.push('matches.status = @status');
    params.status = status;
  }

  if (search) {
    clauses.push('LOWER(matches.opponent_team) LIKE @search');
    params.search = `%${search}%`;
  }

  const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
  const orderBy = sort === 'result' ? 'ORDER BY matches.status, matches.match_date' : 'ORDER BY matches.match_date';

  const rows = db.prepare(`${matchSelectSql(where)} ${orderBy}`).all(params) as MatchRow[];
  response.json(rows.map(toMatch));
});

matchesRouter.get('/:id', (request, response) => {
  const match = getMatchWithPlayers(request.params.id);

  if (!match) {
    response.status(404).json({ message: 'Match not found' });
    return;
  }

  response.json(match);
});

matchesRouter.post('/', (request, response) => {
  const match = request.body;
  const status = normalizeStatus(match.ourScore, match.opponentScore, match.status);

  const result = db
    .prepare(
      `
      INSERT INTO matches (opponent_team, match_date, stadium_id, spectators, our_score, opponent_score, status)
      VALUES (@opponentTeam, @matchDate, @stadiumId, @spectators, @ourScore, @opponentScore, @status)
    `,
    )
    .run({
      opponentTeam: match.opponentTeam,
      matchDate: match.matchDate,
      stadiumId: match.stadiumId ?? null,
      spectators: Number(match.spectators ?? 0),
      ourScore: match.ourScore ?? null,
      opponentScore: match.opponentScore ?? null,
      status,
    });

  response.status(201).json(getMatchWithPlayers(Number(result.lastInsertRowid)));
});

matchesRouter.put('/:id', (request, response) => {
  const match = request.body;
  const status = normalizeStatus(match.ourScore, match.opponentScore, match.status);

  const result = db
    .prepare(
      `
      UPDATE matches
      SET opponent_team = @opponentTeam,
          match_date = @matchDate,
          stadium_id = @stadiumId,
          spectators = @spectators,
          our_score = @ourScore,
          opponent_score = @opponentScore,
          status = @status
      WHERE id = @id
    `,
    )
    .run({
      id: request.params.id,
      opponentTeam: match.opponentTeam,
      matchDate: match.matchDate,
      stadiumId: match.stadiumId ?? null,
      spectators: Number(match.spectators ?? 0),
      ourScore: match.ourScore ?? null,
      opponentScore: match.opponentScore ?? null,
      status,
    });

  if (result.changes === 0) {
    response.status(404).json({ message: 'Match not found' });
    return;
  }

  response.json(getMatchWithPlayers(request.params.id));
});

matchesRouter.delete('/:id', (request, response) => {
  const result = db.prepare('DELETE FROM matches WHERE id = ?').run(request.params.id);

  if (result.changes === 0) {
    response.status(404).json({ message: 'Match not found' });
    return;
  }

  response.status(204).send();
});

matchesRouter.post('/:id/players', (request, response) => {
  const match = db.prepare('SELECT id FROM matches WHERE id = ?').get(request.params.id);
  const player = db.prepare('SELECT id FROM players WHERE id = ?').get(request.body.playerId);

  if (!match || !player) {
    response.status(404).json({ message: 'Match or player not found' });
    return;
  }

  db.prepare('INSERT OR IGNORE INTO match_players (match_id, player_id) VALUES (?, ?)').run(
    request.params.id,
    request.body.playerId,
  );

  response.status(201).json(getMatchWithPlayers(request.params.id));
});

matchesRouter.delete('/:id/players/:playerId', (request, response) => {
  const result = db
    .prepare('DELETE FROM match_players WHERE match_id = ? AND player_id = ?')
    .run(request.params.id, request.params.playerId);

  if (result.changes === 0) {
    response.status(404).json({ message: 'Match player link not found' });
    return;
  }

  response.json(getMatchWithPlayers(request.params.id));
});
