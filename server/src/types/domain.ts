export type PlayerRow = {
  id: number;
  first_name: string;
  last_name: string;
  birth_date: string;
  position: string;
  player_status: string;
  health_status: string;
  salary: number;
};

export type StadiumRow = {
  id: number;
  name: string;
  city: string;
  capacity: number;
  seat_price: number;
};

export type MatchRow = {
  id: number;
  opponent_team: string;
  match_date: string;
  stadium_id: number | null;
  spectators: number;
  our_score: number | null;
  opponent_score: number | null;
  status: string;
  stadium_name?: string | null;
  stadium_city?: string | null;
  capacity?: number | null;
  seat_price?: number | null;
};

export function toPlayer(row: PlayerRow) {
  return {
    id: row.id,
    firstName: row.first_name,
    lastName: row.last_name,
    birthDate: row.birth_date,
    position: row.position,
    playerStatus: row.player_status,
    healthStatus: row.health_status,
    salary: row.salary,
  };
}

export function toStadium(row: StadiumRow) {
  return {
    id: row.id,
    name: row.name,
    city: row.city,
    capacity: row.capacity,
    seatPrice: row.seat_price,
  };
}

export function toMatch(row: MatchRow) {
  return {
    id: row.id,
    opponentTeam: row.opponent_team,
    matchDate: row.match_date,
    stadiumId: row.stadium_id,
    spectators: row.spectators,
    ourScore: row.our_score,
    opponentScore: row.opponent_score,
    status: row.status,
    stadium: row.stadium_id
      ? {
          id: row.stadium_id,
          name: row.stadium_name,
          city: row.stadium_city,
          capacity: row.capacity,
          seatPrice: row.seat_price,
        }
      : null,
  };
}
