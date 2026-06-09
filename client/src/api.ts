import type { Match, MatchDetails, MatchInput, Player, PlayerInput, Stadium, StadiumInput } from './types'

async function apiGet<T>(path: string): Promise<T> {
  const response = await fetch(path)

  if (!response.ok) {
    throw new Error(`Request failed: ${response.status}`)
  }

  return response.json() as Promise<T>
}

async function apiSend<T>(path: string, method: 'POST' | 'PUT', body: unknown): Promise<T> {
  const response = await fetch(path, {
    body: JSON.stringify(body),
    headers: {
      'Content-Type': 'application/json',
    },
    method,
  })

  if (!response.ok) {
    throw new Error(`Request failed: ${response.status}`)
  }

  return response.json() as Promise<T>
}

async function apiDelete(path: string): Promise<void> {
  const response = await fetch(path, {
    method: 'DELETE',
  })

  if (!response.ok) {
    throw new Error(`Request failed: ${response.status}`)
  }
}

async function apiDeleteJson<T>(path: string): Promise<T> {
  const response = await fetch(path, {
    method: 'DELETE',
  })

  if (!response.ok) {
    throw new Error(`Request failed: ${response.status}`)
  }

  return response.json() as Promise<T>
}

export function getPlayers() {
  return apiGet<Player[]>('/api/players')
}

export function createPlayer(player: PlayerInput) {
  return apiSend<Player>('/api/players', 'POST', player)
}

export function updatePlayer(id: number, player: PlayerInput) {
  return apiSend<Player>(`/api/players/${id}`, 'PUT', player)
}

export function deletePlayer(id: number) {
  return apiDelete(`/api/players/${id}`)
}

export function getStadiums() {
  return apiGet<Stadium[]>('/api/stadiums')
}

export function createStadium(stadium: StadiumInput) {
  return apiSend<Stadium>('/api/stadiums', 'POST', stadium)
}

export function updateStadium(id: number, stadium: StadiumInput) {
  return apiSend<Stadium>(`/api/stadiums/${id}`, 'PUT', stadium)
}

export function deleteStadium(id: number) {
  return apiDelete(`/api/stadiums/${id}`)
}

export function getMatches() {
  return apiGet<Match[]>('/api/matches')
}

export function getMatchDetails(id: number) {
  return apiGet<MatchDetails>(`/api/matches/${id}`)
}

export function createMatch(match: MatchInput) {
  return apiSend<Match>('/api/matches', 'POST', match)
}

export function updateMatch(id: number, match: MatchInput) {
  return apiSend<Match>(`/api/matches/${id}`, 'PUT', match)
}

export function deleteMatch(id: number) {
  return apiDelete(`/api/matches/${id}`)
}

export function addMatchPlayer(matchId: number, playerId: number) {
  return apiSend<MatchDetails>(`/api/matches/${matchId}/players`, 'POST', { playerId })
}

export function removeMatchPlayer(matchId: number, playerId: number) {
  return apiDeleteJson<MatchDetails>(`/api/matches/${matchId}/players/${playerId}`)
}
