import { useCallback, useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'

import {
  addMatchPlayer,
  createMatch,
  createPlayer,
  createStadium,
  deleteMatch,
  deletePlayer,
  deleteStadium,
  getMatchDetails,
  getMatches,
  getPlayers,
  getStadiums,
  removeMatchPlayer,
  updateMatch,
  updatePlayer,
  updateStadium,
} from './api'
import './App.css'
import type { Match, MatchDetails, MatchInput, Player, PlayerInput, Stadium, StadiumInput } from './types'

type View = 'dashboard' | 'matches' | 'players' | 'stadiums'

const navItems: Array<{ id: View; label: string }> = [
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'matches', label: 'Matches' },
  { id: 'players', label: 'Players' },
  { id: 'stadiums', label: 'Stadiums' },
]

const statusLabels: Record<Match['status'], string> = {
  scheduled: 'Scheduled',
  won: 'Won',
  lost: 'Lost',
  draw: 'Draw',
}

const emptyPlayerForm: PlayerInput = {
  firstName: '',
  lastName: '',
  birthDate: '2002-01-01',
  position: 'Midfielder',
  playerStatus: 'reserve',
  healthStatus: 'fit',
  salary: 25000,
}

const emptyStadiumForm: StadiumInput = {
  name: '',
  city: '',
  capacity: 8000,
  seatPrice: 200,
}

const emptyMatchForm: MatchInput = {
  opponentTeam: '',
  matchDate: '2026-06-20T18:00',
  stadiumId: null,
  spectators: 0,
  ourScore: null,
  opponentScore: null,
  status: 'scheduled',
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat('en', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(value))
}

function formatMoney(value: number) {
  return new Intl.NumberFormat('en', {
    maximumFractionDigits: 0,
  }).format(value)
}

function toDateTimeInputValue(value: string) {
  const date = new Date(value)
  const offset = date.getTimezoneOffset()
  const localDate = new Date(date.getTime() - offset * 60_000)

  return localDate.toISOString().slice(0, 16)
}

function toApiDateTime(value: string) {
  return new Date(value).toISOString()
}

function calculateReadiness(match: Match, squadCount = 0) {
  let score = 20

  if (match.stadiumId) score += 25
  if (match.spectators > 0) score += 20
  if (squadCount > 0) score += 25
  if (match.status !== 'scheduled') score += 10

  return Math.min(score, 100)
}

function App() {
  const [activeView, setActiveView] = useState<View>('dashboard')
  const [players, setPlayers] = useState<Player[]>([])
  const [stadiums, setStadiums] = useState<Stadium[]>([])
  const [matches, setMatches] = useState<Match[]>([])
  const [matchSquadCounts, setMatchSquadCounts] = useState<Record<number, number>>({})
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const loadData = useCallback(() => {
    setIsLoading(true)

    Promise.all([getPlayers(), getStadiums(), getMatches()])
      .then(async ([playersData, stadiumsData, matchesData]) => {
        const matchDetails = await Promise.all(matchesData.map((match) => getMatchDetails(match.id)))
        const squadCounts = Object.fromEntries(
          matchDetails.map((match) => [match.id, match.players.length]),
        )

        setPlayers(playersData)
        setStadiums(stadiumsData)
        setMatches(matchesData)
        setMatchSquadCounts(squadCounts)
        setError(null)
      })
      .catch(() => {
        setError('Could not load data from the API.')
      })
      .finally(() => {
        setIsLoading(false)
      })
  }, [])

  useEffect(() => {
    loadData()
  }, [loadData])

  const handleCreatePlayer = async (player: PlayerInput) => {
    const createdPlayer = await createPlayer(player)
    setPlayers((currentPlayers) =>
      [...currentPlayers, createdPlayer].sort((a, b) => a.lastName.localeCompare(b.lastName)),
    )
  }

  const handleUpdatePlayer = async (id: number, player: PlayerInput) => {
    const updatedPlayer = await updatePlayer(id, player)
    setPlayers((currentPlayers) =>
      currentPlayers
        .map((currentPlayer) => (currentPlayer.id === id ? updatedPlayer : currentPlayer))
        .sort((a, b) => a.lastName.localeCompare(b.lastName)),
    )
  }

  const handleDeletePlayer = async (id: number) => {
    await deletePlayer(id)
    setPlayers((currentPlayers) => currentPlayers.filter((player) => player.id !== id))
  }

  const handleCreateStadium = async (stadium: StadiumInput) => {
    const createdStadium = await createStadium(stadium)
    setStadiums((currentStadiums) =>
      [...currentStadiums, createdStadium].sort((a, b) => a.name.localeCompare(b.name)),
    )
  }

  const handleUpdateStadium = async (id: number, stadium: StadiumInput) => {
    const updatedStadium = await updateStadium(id, stadium)
    setStadiums((currentStadiums) =>
      currentStadiums
        .map((currentStadium) => (currentStadium.id === id ? updatedStadium : currentStadium))
        .sort((a, b) => a.name.localeCompare(b.name)),
    )
    setMatches((currentMatches) =>
      currentMatches.map((match) =>
        match.stadiumId === id
          ? {
              ...match,
              stadium: updatedStadium,
            }
          : match,
      ),
    )
  }

  const handleDeleteStadium = async (id: number) => {
    await deleteStadium(id)
    setStadiums((currentStadiums) => currentStadiums.filter((stadium) => stadium.id !== id))
    setMatches((currentMatches) =>
      currentMatches.map((match) =>
        match.stadiumId === id
          ? {
              ...match,
              stadium: null,
              stadiumId: null,
            }
          : match,
      ),
    )
  }

  const enrichMatch = (match: Match): Match => ({
    ...match,
    stadium: match.stadium ?? stadiums.find((stadium) => stadium.id === match.stadiumId) ?? null,
  })

  const handleCreateMatch = async (match: MatchInput) => {
    const createdMatch = enrichMatch(await createMatch(match))
    setMatches((currentMatches) =>
      [...currentMatches, createdMatch].sort(
        (a, b) => new Date(a.matchDate).getTime() - new Date(b.matchDate).getTime(),
      ),
    )
  }

  const handleUpdateMatch = async (id: number, match: MatchInput) => {
    const updatedMatch = enrichMatch(await updateMatch(id, match))
    setMatches((currentMatches) =>
      currentMatches
        .map((currentMatch) => (currentMatch.id === id ? updatedMatch : currentMatch))
        .sort((a, b) => new Date(a.matchDate).getTime() - new Date(b.matchDate).getTime()),
    )
  }

  const handleDeleteMatch = async (id: number) => {
    await deleteMatch(id)
    setMatches((currentMatches) => currentMatches.filter((match) => match.id !== id))
    setMatchSquadCounts((currentCounts) => {
      const nextCounts = { ...currentCounts }
      delete nextCounts[id]
      return nextCounts
    })
  }

  const handleSquadCountChange = (matchId: number, squadCount: number) => {
    setMatchSquadCounts((currentCounts) => ({
      ...currentCounts,
      [matchId]: squadCount,
    }))
  }

  const upcomingMatches = useMemo(
    () =>
      [...matches]
        .filter((match) => match.status === 'scheduled')
        .sort((a, b) => new Date(a.matchDate).getTime() - new Date(b.matchDate).getTime()),
    [matches],
  )

  const availablePlayers = players.filter((player) => player.healthStatus === 'fit').length
  const maxSeats = stadiums.reduce((total, stadium) => total + stadium.capacity, 0)
  const nearestMatch = upcomingMatches[0] ?? null
  const nearestMatchReadiness = nearestMatch
    ? calculateReadiness(nearestMatch, matchSquadCounts[nearestMatch.id] ?? 0)
    : 0
  const currentViewTitle = navItems.find((item) => item.id === activeView)?.label ?? 'Dashboard'

  return (
    <main className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-mark">FMP</span>
          <div>
            <strong>Football Match Planner</strong>
            <span>team operations</span>
          </div>
        </div>

        <nav className="nav-list" aria-label="Main navigation">
          {navItems.map((item) => (
            <button
              className={activeView === item.id ? 'active' : ''}
              key={item.id}
              onClick={() => setActiveView(item.id)}
              type="button"
            >
              {item.label}
            </button>
          ))}
        </nav>
      </aside>

      <section className="workspace">
        <header className="topbar">
          <div>
            <p className="eyebrow">Season control room</p>
            <h1>{activeView === 'dashboard' ? 'Plan matches without losing the squad context.' : currentViewTitle}</h1>
          </div>
          <button disabled={isLoading} onClick={loadData} type="button">
            Refresh
          </button>
        </header>

        {isLoading && <section className="panel empty-state">Loading football operations...</section>}
        {error && <section className="panel empty-state">{error}</section>}

        {!isLoading && !error && activeView === 'dashboard' && (
          <>
            <section className="summary-grid" aria-label="Project summary">
              <article>
                <span>Players</span>
                <strong>{players.length}</strong>
                <p>{availablePlayers} available today</p>
              </article>
              <article>
                <span>Upcoming</span>
                <strong>{upcomingMatches.length}</strong>
                <p>{upcomingMatches.filter((match) => !match.stadiumId).length} need stadium confirmation</p>
              </article>
              <article>
                <span>Stadiums</span>
                <strong>{stadiums.length}</strong>
                <p>{formatMoney(maxSeats)} total seats</p>
              </article>
            </section>

            {nearestMatch && (
              <section className="panel dashboard-focus">
                <div>
                  <p className="eyebrow">Next match</p>
                  <h2>{nearestMatch.opponentTeam}</h2>
                  <span>
                    {formatDate(nearestMatch.matchDate)} · {nearestMatch.stadium?.name ?? 'No stadium'} ·{' '}
                    {matchSquadCounts[nearestMatch.id] ?? 0} players selected
                  </span>
                </div>
                <div className="readiness focus-readiness">
                  <span>{nearestMatchReadiness}% ready</span>
                  <div className="meter" aria-hidden="true">
                    <i style={{ width: `${nearestMatchReadiness}%` }} />
                  </div>
                </div>
              </section>
            )}

            <section className="panel">
              <div className="panel-heading">
                <div>
                  <p className="eyebrow">Match readiness</p>
                  <h2>Upcoming fixtures</h2>
                </div>
                <span className="status-pill">Live data</span>
              </div>

              <div className="match-list">
                {upcomingMatches.map((match) => {
                  const squadCount = matchSquadCounts[match.id] ?? 0
                  const readiness = calculateReadiness(match, squadCount)

                  return (
                    <article className="match-row" key={match.id}>
                      <div>
                        <strong>{match.opponentTeam}</strong>
                        <span>
                          {formatDate(match.matchDate)} · {match.stadium?.name ?? 'Not selected'} · {squadCount} players
                        </span>
                      </div>
                      <div className="readiness">
                        <span>{readiness}%</span>
                        <div className="meter" aria-hidden="true">
                          <i style={{ width: `${readiness}%` }} />
                        </div>
                      </div>
                    </article>
                  )
                })}
              </div>
            </section>
          </>
        )}

        {!isLoading && !error && activeView === 'matches' && (
          <MatchesView
            matches={matches}
            onCreate={handleCreateMatch}
            onDelete={handleDeleteMatch}
            onSquadChange={handleSquadCountChange}
            onUpdate={handleUpdateMatch}
            players={players}
            stadiums={stadiums}
          />
        )}
        {!isLoading && !error && activeView === 'players' && (
          <PlayersView
            onCreate={handleCreatePlayer}
            onDelete={handleDeletePlayer}
            onUpdate={handleUpdatePlayer}
            players={players}
          />
        )}
        {!isLoading && !error && activeView === 'stadiums' && (
          <StadiumsView
            onCreate={handleCreateStadium}
            onDelete={handleDeleteStadium}
            onUpdate={handleUpdateStadium}
            stadiums={stadiums}
          />
        )}
      </section>
    </main>
  )
}

function MatchesView({
  matches,
  onCreate,
  onDelete,
  onSquadChange,
  onUpdate,
  players,
  stadiums,
}: {
  matches: Match[]
  onCreate: (match: MatchInput) => Promise<void>
  onDelete: (id: number) => Promise<void>
  onSquadChange: (matchId: number, squadCount: number) => void
  onUpdate: (id: number, match: MatchInput) => Promise<void>
  players: Player[]
  stadiums: Stadium[]
}) {
  const [editingMatchId, setEditingMatchId] = useState<number | null>(null)
  const [form, setForm] = useState<MatchInput>(emptyMatchForm)
  const [selectedMatch, setSelectedMatch] = useState<MatchDetails | null>(null)
  const [selectedPlayerId, setSelectedPlayerId] = useState('')
  const [matchSearch, setMatchSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<Match['status'] | 'all'>('all')
  const [matchSort, setMatchSort] = useState<'date' | 'result'>('date')
  const [isSaving, setIsSaving] = useState(false)
  const [isSquadSaving, setIsSquadSaving] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)

  const isEditing = editingMatchId !== null

  const updateField = (field: keyof MatchInput, value: string) => {
    setForm((currentForm) => {
      if (field === 'stadiumId') {
        return {
          ...currentForm,
          stadiumId: value ? Number(value) : null,
        }
      }

      if (field === 'spectators') {
        return {
          ...currentForm,
          spectators: Number(value),
        }
      }

      if (field === 'ourScore' || field === 'opponentScore') {
        return {
          ...currentForm,
          [field]: value === '' ? null : Number(value),
        }
      }

      return {
        ...currentForm,
        [field]: value,
      }
    })
  }

  const resetForm = () => {
    setEditingMatchId(null)
    setForm(emptyMatchForm)
    setFormError(null)
  }

  const openSquad = async (match: Match) => {
    setFormError(null)
    setIsSquadSaving(true)

    try {
      const details = await getMatchDetails(match.id)
      setSelectedMatch(details)
      setSelectedPlayerId('')
    } catch {
      setFormError('Could not load match squad.')
    } finally {
      setIsSquadSaving(false)
    }
  }

  const startEditing = (match: Match) => {
    setEditingMatchId(match.id)
    setForm({
      opponentTeam: match.opponentTeam,
      matchDate: toDateTimeInputValue(match.matchDate),
      stadiumId: match.stadiumId,
      spectators: match.spectators,
      ourScore: match.ourScore,
      opponentScore: match.opponentScore,
      status: match.status,
    })
    setFormError(null)
  }

  const submitMatch = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    if (!form.opponentTeam.trim()) {
      setFormError('Opponent team is required.')
      return
    }

    setIsSaving(true)
    setFormError(null)

    const payload: MatchInput = {
      ...form,
      matchDate: toApiDateTime(form.matchDate),
      status: form.ourScore === null || form.opponentScore === null ? 'scheduled' : form.status,
    }

    try {
      if (isEditing) {
        await onUpdate(editingMatchId, payload)
      } else {
        await onCreate(payload)
      }

      resetForm()
    } catch {
      setFormError('Could not save match.')
    } finally {
      setIsSaving(false)
    }
  }

  const removeMatch = async (id: number) => {
    setIsSaving(true)
    setFormError(null)

    try {
      await onDelete(id)

      if (editingMatchId === id) {
        resetForm()
      }

      if (selectedMatch?.id === id) {
        setSelectedMatch(null)
        setSelectedPlayerId('')
      }
    } catch {
      setFormError('Could not delete match.')
    } finally {
      setIsSaving(false)
    }
  }

  const addPlayerToSquad = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    if (!selectedMatch || !selectedPlayerId) {
      return
    }

    setIsSquadSaving(true)
    setFormError(null)

    try {
      const details = await addMatchPlayer(selectedMatch.id, Number(selectedPlayerId))
      setSelectedMatch(details)
      onSquadChange(details.id, details.players.length)
      setSelectedPlayerId('')
    } catch {
      setFormError('Could not add player to squad.')
    } finally {
      setIsSquadSaving(false)
    }
  }

  const removePlayerFromSquad = async (playerId: number) => {
    if (!selectedMatch) {
      return
    }

    setIsSquadSaving(true)
    setFormError(null)

    try {
      const details = await removeMatchPlayer(selectedMatch.id, playerId)
      setSelectedMatch(details)
      onSquadChange(details.id, details.players.length)
    } catch {
      setFormError('Could not remove player from squad.')
    } finally {
      setIsSquadSaving(false)
    }
  }

  const availableSquadPlayers = selectedMatch
    ? players.filter((player) => !selectedMatch.players.some((squadPlayer) => squadPlayer.id === player.id))
    : []

  const filteredMatches = [...matches]
    .filter((match) => {
      const query = matchSearch.trim().toLowerCase()

      if (!query) {
        return true
      }

      return (
        match.opponentTeam.toLowerCase().includes(query) ||
        match.stadium?.name.toLowerCase().includes(query) ||
        formatDate(match.matchDate).toLowerCase().includes(query)
      )
    })
    .filter((match) => statusFilter === 'all' || match.status === statusFilter)
    .sort((a, b) => {
      if (matchSort === 'result') {
        return a.status.localeCompare(b.status) || new Date(a.matchDate).getTime() - new Date(b.matchDate).getTime()
      }

      return new Date(a.matchDate).getTime() - new Date(b.matchDate).getTime()
    })

  return (
    <div className="content-stack">
      <section className="panel form-panel">
        <div className="panel-heading">
          <div>
            <p className="eyebrow">Fixture editor</p>
            <h2>{isEditing ? 'Edit match' : 'Add match'}</h2>
          </div>
          {isEditing && (
            <button className="ghost-button" onClick={resetForm} type="button">
              Cancel edit
            </button>
          )}
        </div>

        <form className="editor-form match-form" onSubmit={submitMatch}>
          <label>
            Opponent team
            <input
              onChange={(event) => updateField('opponentTeam', event.target.value)}
              required
              type="text"
              value={form.opponentTeam}
            />
          </label>
          <label>
            Match date
            <input
              onChange={(event) => updateField('matchDate', event.target.value)}
              required
              type="datetime-local"
              value={form.matchDate}
            />
          </label>
          <label>
            Stadium
            <select onChange={(event) => updateField('stadiumId', event.target.value)} value={form.stadiumId ?? ''}>
              <option value="">Not selected</option>
              {stadiums.map((stadium) => (
                <option key={stadium.id} value={stadium.id}>
                  {stadium.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Spectators
            <input
              min="0"
              onChange={(event) => updateField('spectators', event.target.value)}
              required
              type="number"
              value={form.spectators}
            />
          </label>
          <label>
            Our score
            <input
              min="0"
              onChange={(event) => updateField('ourScore', event.target.value)}
              type="number"
              value={form.ourScore ?? ''}
            />
          </label>
          <label>
            Opponent score
            <input
              min="0"
              onChange={(event) => updateField('opponentScore', event.target.value)}
              type="number"
              value={form.opponentScore ?? ''}
            />
          </label>

          <div className="form-actions">
            {formError && <span className="form-error">{formError}</span>}
            <button disabled={isSaving} type="submit">
              {isSaving ? 'Saving...' : isEditing ? 'Save changes' : 'Add match'}
            </button>
          </div>
        </form>
      </section>

      <section className="panel">
        <div className="panel-heading">
          <div>
            <p className="eyebrow">Calendar</p>
            <h2>Matches</h2>
          </div>
          <span className="status-pill">{filteredMatches.length} shown</span>
        </div>

        <div className="list-tools">
          <label>
            Search
            <input
              onChange={(event) => setMatchSearch(event.target.value)}
              placeholder="Opponent, stadium, date"
              type="search"
              value={matchSearch}
            />
          </label>
          <label>
            Status
            <select onChange={(event) => setStatusFilter(event.target.value as Match['status'] | 'all')} value={statusFilter}>
              <option value="all">All</option>
              <option value="scheduled">Scheduled</option>
              <option value="won">Won</option>
              <option value="lost">Lost</option>
              <option value="draw">Draw</option>
            </select>
          </label>
          <label>
            Sort
            <select onChange={(event) => setMatchSort(event.target.value as 'date' | 'result')} value={matchSort}>
              <option value="date">Date</option>
              <option value="result">Result</option>
            </select>
          </label>
        </div>

        <div className="data-list">
          {filteredMatches.length === 0 && <p className="empty-copy">No matches found.</p>}
          {filteredMatches.map((match) => (
            <article className="data-row match-data-row" key={match.id}>
              <div>
                <strong>{match.opponentTeam}</strong>
                <span>{formatDate(match.matchDate)}</span>
              </div>
              <div>
                <strong>{match.stadium?.name ?? 'No stadium'}</strong>
                <span>{formatMoney(match.spectators)} spectators</span>
              </div>
              <div>
                <strong>
                  {match.ourScore ?? '-'} : {match.opponentScore ?? '-'}
                </strong>
                <span>score</span>
              </div>
              <span className={`result-badge ${match.status}`}>{statusLabels[match.status]}</span>
              <div className="row-actions">
                <button
                  aria-label={`Manage squad ${match.opponentTeam}`}
                  className={selectedMatch?.id === match.id ? 'selected-button' : ''}
                  disabled={isSquadSaving}
                  onClick={() => openSquad(match)}
                  type="button"
                >
                  Squad
                </button>
                <button aria-label={`Edit match ${match.opponentTeam}`} onClick={() => startEditing(match)} type="button">
                  Edit
                </button>
                <button
                  aria-label={`Delete match ${match.opponentTeam}`}
                  className="danger-button"
                  disabled={isSaving}
                  onClick={() => removeMatch(match.id)}
                  type="button"
                >
                  Delete
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>

      {selectedMatch && (
        <section className="panel squad-panel">
          <div className="panel-heading">
            <div>
              <p className="eyebrow">Lineup</p>
              <h2>{selectedMatch.opponentTeam} squad</h2>
            </div>
            <span className="status-pill">{selectedMatch.players.length} selected</span>
          </div>

          <form className="squad-form" onSubmit={addPlayerToSquad}>
            <label>
              Player
              <select
                disabled={availableSquadPlayers.length === 0}
                onChange={(event) => setSelectedPlayerId(event.target.value)}
                value={selectedPlayerId}
              >
                <option value="">Select player</option>
                {availableSquadPlayers.map((player) => (
                  <option key={player.id} value={player.id}>
                    {player.firstName} {player.lastName} · {player.position}
                  </option>
                ))}
              </select>
            </label>
            <button disabled={!selectedPlayerId || isSquadSaving} type="submit">
              Add to squad
            </button>
          </form>

          <div className="squad-list">
            {selectedMatch.players.length === 0 && <p className="empty-copy">No players selected yet.</p>}
            {selectedMatch.players.map((player) => (
              <article className="squad-row" key={player.id}>
                <div>
                  <strong>
                    {player.firstName} {player.lastName}
                  </strong>
                  <span>
                    {player.position} · {player.healthStatus}
                  </span>
                </div>
                <button
                  aria-label={`Remove ${player.firstName} ${player.lastName} from squad`}
                  className="danger-button"
                  disabled={isSquadSaving}
                  onClick={() => removePlayerFromSquad(player.id)}
                  type="button"
                >
                  Remove
                </button>
              </article>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}

function PlayersView({
  onCreate,
  onDelete,
  onUpdate,
  players,
}: {
  onCreate: (player: PlayerInput) => Promise<void>
  onDelete: (id: number) => Promise<void>
  onUpdate: (id: number, player: PlayerInput) => Promise<void>
  players: Player[]
}) {
  const [editingPlayerId, setEditingPlayerId] = useState<number | null>(null)
  const [form, setForm] = useState<PlayerInput>(emptyPlayerForm)
  const [playerSearch, setPlayerSearch] = useState('')
  const [isSaving, setIsSaving] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)

  const isEditing = editingPlayerId !== null

  const updateField = (field: keyof PlayerInput, value: string) => {
    setForm((currentForm) => ({
      ...currentForm,
      [field]: field === 'salary' ? Number(value) : value,
    }))
  }

  const resetForm = () => {
    setEditingPlayerId(null)
    setForm(emptyPlayerForm)
    setFormError(null)
  }

  const startEditing = (player: Player) => {
    setEditingPlayerId(player.id)
    setForm({
      firstName: player.firstName,
      lastName: player.lastName,
      birthDate: player.birthDate,
      position: player.position,
      playerStatus: player.playerStatus,
      healthStatus: player.healthStatus,
      salary: player.salary,
    })
    setFormError(null)
  }

  const submitPlayer = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    if (!form.firstName.trim() || !form.lastName.trim()) {
      setFormError('First name and last name are required.')
      return
    }

    setIsSaving(true)
    setFormError(null)

    try {
      if (isEditing) {
        await onUpdate(editingPlayerId, form)
      } else {
        await onCreate(form)
      }

      resetForm()
    } catch {
      setFormError('Could not save player.')
    } finally {
      setIsSaving(false)
    }
  }

  const removePlayer = async (id: number) => {
    setIsSaving(true)
    setFormError(null)

    try {
      await onDelete(id)

      if (editingPlayerId === id) {
        resetForm()
      }
    } catch {
      setFormError('Could not delete player.')
    } finally {
      setIsSaving(false)
    }
  }

  const filteredPlayers = players.filter((player) => {
    const query = playerSearch.trim().toLowerCase()

    if (!query) {
      return true
    }

    return [
      player.firstName,
      player.lastName,
      player.position,
      player.playerStatus,
      player.healthStatus,
    ].some((value) => value.toLowerCase().includes(query))
  })

  return (
    <div className="content-stack">
      <section className="panel form-panel">
        <div className="panel-heading">
          <div>
            <p className="eyebrow">Squad editor</p>
            <h2>{isEditing ? 'Edit player' : 'Add player'}</h2>
          </div>
          {isEditing && (
            <button className="ghost-button" onClick={resetForm} type="button">
              Cancel edit
            </button>
          )}
        </div>

        <form className="editor-form player-form" onSubmit={submitPlayer}>
          <label>
            First name
            <input
              onChange={(event) => updateField('firstName', event.target.value)}
              required
              type="text"
              value={form.firstName}
            />
          </label>
          <label>
            Last name
            <input
              onChange={(event) => updateField('lastName', event.target.value)}
              required
              type="text"
              value={form.lastName}
            />
          </label>
          <label>
            Birth date
            <input
              onChange={(event) => updateField('birthDate', event.target.value)}
              required
              type="date"
              value={form.birthDate}
            />
          </label>
          <label>
            Position
            <select onChange={(event) => updateField('position', event.target.value)} value={form.position}>
              <option>Goalkeeper</option>
              <option>Defender</option>
              <option>Midfielder</option>
              <option>Winger</option>
              <option>Forward</option>
            </select>
          </label>
          <label>
            Player status
            <select onChange={(event) => updateField('playerStatus', event.target.value)} value={form.playerStatus}>
              <option value="main_squad">Main squad</option>
              <option value="reserve">Reserve</option>
              <option value="academy">Academy</option>
              <option value="inactive">Inactive</option>
            </select>
          </label>
          <label>
            Health status
            <select onChange={(event) => updateField('healthStatus', event.target.value)} value={form.healthStatus}>
              <option value="fit">Fit</option>
              <option value="recovery">Recovery</option>
              <option value="injured">Injured</option>
            </select>
          </label>
          <label>
            Salary, UAH
            <input
              min="0"
              onChange={(event) => updateField('salary', event.target.value)}
              required
              type="number"
              value={form.salary}
            />
          </label>

          <div className="form-actions">
            {formError && <span className="form-error">{formError}</span>}
            <button disabled={isSaving} type="submit">
              {isSaving ? 'Saving...' : isEditing ? 'Save changes' : 'Add player'}
            </button>
          </div>
        </form>
      </section>

      <section className="panel">
        <div className="panel-heading">
          <div>
            <p className="eyebrow">Squad</p>
            <h2>Players</h2>
          </div>
          <span className="status-pill">{filteredPlayers.length} shown</span>
        </div>

        <div className="list-tools one-column">
          <label>
            Search
            <input
              onChange={(event) => setPlayerSearch(event.target.value)}
              placeholder="Name, position, status"
              type="search"
              value={playerSearch}
            />
          </label>
        </div>

        <div className="data-list">
          {filteredPlayers.length === 0 && <p className="empty-copy">No players found.</p>}
          {filteredPlayers.map((player) => (
            <article className="data-row player-row" key={player.id}>
              <div>
                <strong>
                  {player.firstName} {player.lastName}
                </strong>
                <span>{player.position}</span>
              </div>
              <div>
                <strong>{player.playerStatus.replace('_', ' ')}</strong>
                <span>{player.healthStatus}</span>
              </div>
              <span className="money">{formatMoney(player.salary)} UAH</span>
              <div className="row-actions">
                <button
                  aria-label={`Edit ${player.firstName} ${player.lastName}`}
                  onClick={() => startEditing(player)}
                  type="button"
                >
                  Edit
                </button>
                <button
                  aria-label={`Delete ${player.firstName} ${player.lastName}`}
                  className="danger-button"
                  disabled={isSaving}
                  onClick={() => removePlayer(player.id)}
                  type="button"
                >
                  Delete
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  )
}

function StadiumsView({
  onCreate,
  onDelete,
  onUpdate,
  stadiums,
}: {
  onCreate: (stadium: StadiumInput) => Promise<void>
  onDelete: (id: number) => Promise<void>
  onUpdate: (id: number, stadium: StadiumInput) => Promise<void>
  stadiums: Stadium[]
}) {
  const [editingStadiumId, setEditingStadiumId] = useState<number | null>(null)
  const [form, setForm] = useState<StadiumInput>(emptyStadiumForm)
  const [stadiumSearch, setStadiumSearch] = useState('')
  const [isSaving, setIsSaving] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)

  const isEditing = editingStadiumId !== null

  const updateField = (field: keyof StadiumInput, value: string) => {
    setForm((currentForm) => ({
      ...currentForm,
      [field]: field === 'capacity' || field === 'seatPrice' ? Number(value) : value,
    }))
  }

  const resetForm = () => {
    setEditingStadiumId(null)
    setForm(emptyStadiumForm)
    setFormError(null)
  }

  const startEditing = (stadium: Stadium) => {
    setEditingStadiumId(stadium.id)
    setForm({
      name: stadium.name,
      city: stadium.city,
      capacity: stadium.capacity,
      seatPrice: stadium.seatPrice,
    })
    setFormError(null)
  }

  const submitStadium = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    if (!form.name.trim() || !form.city.trim()) {
      setFormError('Name and city are required.')
      return
    }

    setIsSaving(true)
    setFormError(null)

    try {
      if (isEditing) {
        await onUpdate(editingStadiumId, form)
      } else {
        await onCreate(form)
      }

      resetForm()
    } catch {
      setFormError('Could not save stadium.')
    } finally {
      setIsSaving(false)
    }
  }

  const removeStadium = async (id: number) => {
    setIsSaving(true)
    setFormError(null)

    try {
      await onDelete(id)

      if (editingStadiumId === id) {
        resetForm()
      }
    } catch {
      setFormError('Could not delete stadium.')
    } finally {
      setIsSaving(false)
    }
  }

  const filteredStadiums = stadiums.filter((stadium) => {
    const query = stadiumSearch.trim().toLowerCase()

    if (!query) {
      return true
    }

    return [stadium.name, stadium.city].some((value) => value.toLowerCase().includes(query))
  })

  return (
    <div className="content-stack">
      <section className="panel form-panel">
        <div className="panel-heading">
          <div>
            <p className="eyebrow">Venue editor</p>
            <h2>{isEditing ? 'Edit stadium' : 'Add stadium'}</h2>
          </div>
          {isEditing && (
            <button className="ghost-button" onClick={resetForm} type="button">
              Cancel edit
            </button>
          )}
        </div>

        <form className="editor-form stadium-form" onSubmit={submitStadium}>
          <label>
            Stadium name
            <input
              onChange={(event) => updateField('name', event.target.value)}
              required
              type="text"
              value={form.name}
            />
          </label>
          <label>
            City
            <input
              onChange={(event) => updateField('city', event.target.value)}
              required
              type="text"
              value={form.city}
            />
          </label>
          <label>
            Capacity
            <input
              min="1"
              onChange={(event) => updateField('capacity', event.target.value)}
              required
              type="number"
              value={form.capacity}
            />
          </label>
          <label>
            Seat price, UAH
            <input
              min="0"
              onChange={(event) => updateField('seatPrice', event.target.value)}
              required
              type="number"
              value={form.seatPrice}
            />
          </label>

          <div className="form-actions">
            {formError && <span className="form-error">{formError}</span>}
            <button disabled={isSaving} type="submit">
              {isSaving ? 'Saving...' : isEditing ? 'Save changes' : 'Add stadium'}
            </button>
          </div>
        </form>
      </section>

      <section className="panel">
        <div className="panel-heading">
          <div>
            <p className="eyebrow">Venues</p>
            <h2>Stadiums</h2>
          </div>
          <span className="status-pill">{filteredStadiums.length} shown</span>
        </div>

        <div className="list-tools one-column">
          <label>
            Search
            <input
              onChange={(event) => setStadiumSearch(event.target.value)}
              placeholder="Name or city"
              type="search"
              value={stadiumSearch}
            />
          </label>
        </div>

        <div className="data-list">
          {filteredStadiums.length === 0 && <p className="empty-copy">No stadiums found.</p>}
          {filteredStadiums.map((stadium) => (
            <article className="data-row stadium-row" key={stadium.id}>
              <div>
                <strong>{stadium.name}</strong>
                <span>{stadium.city}</span>
              </div>
              <div>
                <strong>{formatMoney(stadium.capacity)} seats</strong>
                <span>{formatMoney(stadium.seatPrice)} UAH per seat</span>
              </div>
              <span className="money">{formatMoney(stadium.capacity * stadium.seatPrice)} UAH</span>
              <div className="row-actions">
                <button aria-label={`Edit ${stadium.name}`} onClick={() => startEditing(stadium)} type="button">
                  Edit
                </button>
                <button
                  aria-label={`Delete ${stadium.name}`}
                  className="danger-button"
                  disabled={isSaving}
                  onClick={() => removeStadium(stadium.id)}
                  type="button"
                >
                  Delete
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  )
}

export default App
