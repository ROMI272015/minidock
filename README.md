# MiniDock

MiniDock is a localhost dashboard for viewing and controlling Docker containers. The React interface talks to a small Express API, which uses the local Docker CLI to list, start, and stop containers.

## Current features

- List running and stopped containers with their IDs, images, statuses, and published ports.
- View total, running, and stopped container counts.
- Refresh the container list.
- Start and stop containers, with operation feedback and an automatic list refresh.
- Check backend availability at `GET /api/health`.

The backend accepts container lifecycle requests only for start and stop. It does not expose a general Docker command interface.

## Technology stack

- Frontend: React, TypeScript, Vite
- Backend: Node.js, TypeScript, Express
- Container operations: local Docker CLI and Docker Engine

## Project structure

```text
backend/
  src/server.ts
  src/services/dockerService.ts
frontend/
  src/App.tsx
  src/index.css
docs/
```

## Prerequisites

- Node.js 22.12 or newer and npm
- Docker CLI and a running local Docker Engine accessible to your user

MiniDock binds the backend and frontend development server to `127.0.0.1`. The backend connects to the local Docker Engine; it does not expose the Docker socket over the network.

## Development setup

Install and start the backend in one terminal:

```sh
cd backend
npm install
npm run dev
```

Install and start the frontend in a second terminal:

```sh
cd frontend
npm install
npm run dev
```

Open the local address printed by Vite, normally `http://127.0.0.1:5173`. Vite forwards `/api` requests to the backend at `http://127.0.0.1:3000`.

## Build

Build the frontend:

```sh
cd frontend
npm run build
```

Build and run the compiled backend:

```sh
cd backend
npm run build
npm start
```

## Project status

**v0.1** — The initial dashboard supports listing containers and starting or stopping them. Restart, logs, monitoring, and other container-management features are not implemented.
