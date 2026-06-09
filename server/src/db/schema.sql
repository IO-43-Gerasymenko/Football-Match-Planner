PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS players (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  first_name TEXT NOT NULL,
  last_name TEXT NOT NULL,
  birth_date TEXT NOT NULL,
  position TEXT NOT NULL,
  player_status TEXT NOT NULL,
  health_status TEXT NOT NULL,
  salary INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS stadiums (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  city TEXT NOT NULL,
  capacity INTEGER NOT NULL,
  seat_price INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS matches (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  opponent_team TEXT NOT NULL,
  match_date TEXT NOT NULL,
  stadium_id INTEGER,
  spectators INTEGER NOT NULL DEFAULT 0,
  our_score INTEGER,
  opponent_score INTEGER,
  status TEXT NOT NULL DEFAULT 'scheduled',
  FOREIGN KEY (stadium_id) REFERENCES stadiums(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS match_players (
  match_id INTEGER NOT NULL,
  player_id INTEGER NOT NULL,
  PRIMARY KEY (match_id, player_id),
  FOREIGN KEY (match_id) REFERENCES matches(id) ON DELETE CASCADE,
  FOREIGN KEY (player_id) REFERENCES players(id) ON DELETE CASCADE
);
