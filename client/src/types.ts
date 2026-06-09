export type Player = {
  id: number
  firstName: string
  lastName: string
  birthDate: string
  position: string
  playerStatus: string
  healthStatus: string
  salary: number
}

export type PlayerInput = Omit<Player, 'id'>

export type Stadium = {
  id: number
  name: string
  city: string
  capacity: number
  seatPrice: number
}

export type StadiumInput = Omit<Stadium, 'id'>

export type Match = {
  id: number
  opponentTeam: string
  matchDate: string
  stadiumId: number | null
  spectators: number
  ourScore: number | null
  opponentScore: number | null
  status: 'scheduled' | 'won' | 'lost' | 'draw'
  stadium: Stadium | null
}

export type MatchInput = {
  opponentTeam: string
  matchDate: string
  stadiumId: number | null
  spectators: number
  ourScore: number | null
  opponentScore: number | null
  status: Match['status']
}

export type MatchDetails = Match & {
  players: Player[]
}
