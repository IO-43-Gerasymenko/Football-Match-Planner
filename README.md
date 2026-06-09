# Football Match Planner

Minimal football match planning app for a university project.

## Stack

- Client: React, Vite, TypeScript
- Server: Node.js, Express, TypeScript
- Database: SQLite via better-sqlite3

## Scripts

```bash
npm install
npm run dev
```

Client runs on `http://localhost:5173`.
API runs on `http://localhost:4000`.

Health check:

```bash
curl http://localhost:4000/api/health
```

## API Draft

```txt
GET    /api/players?search=
POST   /api/players
GET    /api/players/:id
PUT    /api/players/:id
DELETE /api/players/:id

GET    /api/stadiums?search=
POST   /api/stadiums
GET    /api/stadiums/:id
PUT    /api/stadiums/:id
DELETE /api/stadiums/:id

GET    /api/matches?status=&search=&sort=date|result
POST   /api/matches
GET    /api/matches/:id
PUT    /api/matches/:id
DELETE /api/matches/:id

POST   /api/matches/:id/players
DELETE /api/matches/:id/players/:playerId
```

## Project Shape

```txt
client/   React application
server/   Express API and SQLite database layer
```
