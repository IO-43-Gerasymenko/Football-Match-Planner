import { db } from './database.js';

export function seedDatabase() {
  const existingPlayers = db.prepare('SELECT COUNT(*) AS count FROM players').get() as {
    count: number;
  };

  if (existingPlayers.count > 0) {
    return;
  }

  const insertPlayer = db.prepare(`
    INSERT INTO players (first_name, last_name, birth_date, position, player_status, health_status, salary)
    VALUES (@firstName, @lastName, @birthDate, @position, @playerStatus, @healthStatus, @salary)
  `);

  const insertStadium = db.prepare(`
    INSERT INTO stadiums (name, city, capacity, seat_price)
    VALUES (@name, @city, @capacity, @seatPrice)
  `);

  const insertMatch = db.prepare(`
    INSERT INTO matches (opponent_team, match_date, stadium_id, spectators, our_score, opponent_score, status)
    VALUES (@opponentTeam, @matchDate, @stadiumId, @spectators, @ourScore, @opponentScore, @status)
  `);

  const insertMatchPlayer = db.prepare(`
    INSERT INTO match_players (match_id, player_id)
    VALUES (@matchId, @playerId)
  `);

  const seed = db.transaction(() => {
    const stadiumIds = [
      Number(
        insertStadium.run({ name: 'Central Arena', city: 'Kyiv', capacity: 12400, seatPrice: 280 })
          .lastInsertRowid,
      ),
      Number(
        insertStadium.run({ name: 'North Field', city: 'Lviv', capacity: 7200, seatPrice: 190 })
          .lastInsertRowid,
      ),
      Number(
        insertStadium.run({ name: 'Riverside Ground', city: 'Dnipro', capacity: 9800, seatPrice: 230 })
          .lastInsertRowid,
      ),
    ];

    const playerIds = [
      Number(
        insertPlayer.run({
          firstName: 'Oleksandr',
          lastName: 'Stepanov',
          birthDate: '2003-04-18',
          position: 'Forward',
          playerStatus: 'main_squad',
          healthStatus: 'fit',
          salary: 42000,
        }).lastInsertRowid,
      ),
      Number(
        insertPlayer.run({
          firstName: 'Maksym',
          lastName: 'Bondarenko',
          birthDate: '2001-09-02',
          position: 'Midfielder',
          playerStatus: 'main_squad',
          healthStatus: 'fit',
          salary: 39000,
        }).lastInsertRowid,
      ),
      Number(
        insertPlayer.run({
          firstName: 'Artem',
          lastName: 'Koval',
          birthDate: '2000-11-21',
          position: 'Defender',
          playerStatus: 'reserve',
          healthStatus: 'recovery',
          salary: 26000,
        }).lastInsertRowid,
      ),
      Number(
        insertPlayer.run({
          firstName: 'Danylo',
          lastName: 'Melnyk',
          birthDate: '1999-06-10',
          position: 'Goalkeeper',
          playerStatus: 'main_squad',
          healthStatus: 'fit',
          salary: 45000,
        }).lastInsertRowid,
      ),
      Number(
        insertPlayer.run({
          firstName: 'Ivan',
          lastName: 'Shevchuk',
          birthDate: '2004-02-27',
          position: 'Winger',
          playerStatus: 'academy',
          healthStatus: 'fit',
          salary: 15000,
        }).lastInsertRowid,
      ),
    ];

    const matchIds = [
      Number(
        insertMatch.run({
          opponentTeam: 'FC Dnipro',
          matchDate: '2026-06-12T18:30:00.000Z',
          stadiumId: stadiumIds[0],
          spectators: 8600,
          ourScore: null,
          opponentScore: null,
          status: 'scheduled',
        }).lastInsertRowid,
      ),
      Number(
        insertMatch.run({
          opponentTeam: 'Lviv United',
          matchDate: '2026-06-18T17:00:00.000Z',
          stadiumId: stadiumIds[1],
          spectators: 5200,
          ourScore: null,
          opponentScore: null,
          status: 'scheduled',
        }).lastInsertRowid,
      ),
      Number(
        insertMatch.run({
          opponentTeam: 'Metalist City',
          matchDate: '2026-05-30T16:00:00.000Z',
          stadiumId: stadiumIds[2],
          spectators: 9100,
          ourScore: 2,
          opponentScore: 1,
          status: 'won',
        }).lastInsertRowid,
      ),
    ];

    for (const matchId of matchIds) {
      for (const playerId of playerIds.slice(0, 4)) {
        insertMatchPlayer.run({ matchId, playerId });
      }
    }
  });

  seed();
}
