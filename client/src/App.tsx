import './App.css'

const nextMatches = [
  { opponent: 'FC Dnipro', date: '12 Jun', place: 'Central Arena', readiness: 82 },
  { opponent: 'Lviv United', date: '18 Jun', place: 'North Field', readiness: 61 },
  { opponent: 'Metalist City', date: '24 Jun', place: 'Not selected', readiness: 34 },
]

function App() {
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
          <a className="active" href="#dashboard">Dashboard</a>
          <a href="#matches">Matches</a>
          <a href="#players">Players</a>
          <a href="#stadiums">Stadiums</a>
        </nav>
      </aside>

      <section className="workspace">
        <header className="topbar">
          <div>
            <p className="eyebrow">Season control room</p>
            <h1>Plan matches without losing the squad context.</h1>
          </div>
          <button type="button">New match</button>
        </header>

        <section className="summary-grid" aria-label="Project summary">
          <article>
            <span>Players</span>
            <strong>24</strong>
            <p>19 available today</p>
          </article>
          <article>
            <span>Upcoming</span>
            <strong>7</strong>
            <p>3 need stadium confirmation</p>
          </article>
          <article>
            <span>Stadiums</span>
            <strong>5</strong>
            <p>12,400 max seats</p>
          </article>
        </section>

        <section className="panel">
          <div className="panel-heading">
            <div>
              <p className="eyebrow">Match readiness</p>
              <h2>Upcoming fixtures</h2>
            </div>
            <span className="status-pill">Prototype</span>
          </div>

          <div className="match-list">
            {nextMatches.map((match) => (
              <article className="match-row" key={match.opponent}>
                <div>
                  <strong>{match.opponent}</strong>
                  <span>{match.date} · {match.place}</span>
                </div>
                <div className="readiness">
                  <span>{match.readiness}%</span>
                  <div className="meter" aria-hidden="true">
                    <i style={{ width: `${match.readiness}%` }} />
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>
      </section>
    </main>
  )
}

export default App
