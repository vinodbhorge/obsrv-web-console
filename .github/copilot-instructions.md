# Copilot Instructions

## Architecture Overview

This is a **monorepo** with two distinct components:

1. **Backend (`/` root)** — Node.js + Express + TypeScript BFF (Backend for Frontend) server
2. **Frontend (`/web-console-v2/`)** — React 19 + TypeScript SPA (Create React App)

In production (Docker), the React build output is copied into the Express server's `dist/build/` directory and served as static files. The Express server acts as both an API/auth layer and a static file host for the frontend.

### Backend Structure (`src/`)
- `app.ts` — Express app setup: session (PostgreSQL-backed), auth provider, proxies, static files
- `index.ts` — HTTP server entry point
- `main/controllers/` — Request handlers; auto-discovered via `scrapModules` (filesystem scan)
- `main/routes/routesConfig.ts` — Declarative route tree with middleware arrays per route
- `main/proxies/` — HTTP proxy definitions to upstream services (Prometheus, AlertManager, system APIs, etc.)
- `main/middlewares/` — Auto-discovered middleware modules
- `main/services/` — Auth providers (basic/passport, keycloak), OAuth2, Prometheus metrics
- `shared/resources/appConfig.ts` — All configuration via environment variables with defaults
- `shared/utils/fs.ts` — `scrapModules()`: auto-registers all modules in a directory by their exported `name` field

### Frontend Structure (`web-console-v2/src/`)
- `pages/` — Feature pages (Dataset, Dashboard, AlertManager, UserManagement, etc.)
- `services/` — API calls via axios; `http.ts` creates axios instance with `baseURL: '/console'`
- `router/index.tsx` — Route configuration; `UserManagement` route is conditionally shown based on admin/owner role
- `contexts/` — React context providers (Alert, Config)
- `config.ts` / `services/configData.ts` — Runtime config fetched from `/api/config/data` and stored in localStorage

## Build, Test & Lint Commands

### Backend (root)
```bash
npm run build        # TypeScript compile → dist/
npm start            # Run with ts-node (dev)
npm run start:prod   # Run compiled JS (production)
npm test             # Run Jest tests (ts-jest)
npm run lint         # ESLint
npm run lint:fix     # ESLint with auto-fix
npm run prettier     # Check formatting
npm run prettier:fix # Auto-format
```

Run a single backend test:
```bash
npx jest src/main/tests/sample.test.ts
# or by pattern:
npx jest --testNamePattern="<test name>"
```

### Frontend (`web-console-v2/`)
```bash
npm start            # CRA dev server (proxies to localhost:3000)
npm run build        # Production build → build/console/ (postbuild moves static/)
npm test             # React testing library (watch mode; press 'a' for all)
npm run lint         # ESLint on src/**/*.{ts,tsx}
npm run lint-fix     # ESLint with auto-fix
```

Run a single frontend test:
```bash
# From web-console-v2/
npx react-scripts test --testPathPattern="<filename>" --watchAll=false
```

Install frontend deps with `--legacy-peer-deps` (React 19 peer dep conflicts):
```bash
npm install --legacy-peer-deps
```

## Key Conventions

### Auto-discovery pattern (backend)
Controllers, middlewares, and proxies are auto-registered via `scrapModules()` in `shared/utils/fs.ts`. Every module in those directories **must** export a default object with a `name` field. Controllers are looked up by name via `controllers.get('namespace:action')`.

```ts
// Example controller shape
export default {
    name: 'dataset:state',
    handler: (config) => async (req, res, next) => { ... }
};
```

### Route definition pattern (backend)
Routes are declared as a tree in `src/main/resources/routesConfig.ts` — not registered imperatively. Add new routes by extending the config array with `{ path, method, middlewares[] }` objects.

### Auth providers (backend)
Authentication type is set via `AUTHENTICATION_TYPE` env var (`basic` or `keycloak`). The factory in `main/services/authProviderFactory.ts` selects the provider. Passport strategies (Google, AD, OIDC, Keycloak) are configured in `main/services/auth.ts`.

### Authorization (backend)
Role-based access uses `setContext` middleware to attach the required permission, then `authorizationMiddleware` checks `req.session.roles` against `accessControl` map in `main/middlewares/authorization.ts`. Only `admin` role has write permissions on user management routes.

### Schema validation (backend)
Request body validation uses AJV. Schemas are registered in `main/utils/validationSchemas/` and referenced by `entityName` in `schemaValidator` middleware config.

### Frontend API calls
All frontend HTTP calls go through the axios instance in `services/http.ts` with `baseURL: '/console'`. On 401, non-basic auth types redirect to `/console/logout`; basic auth redirects to `/login`.

### Runtime config (frontend)
Config values (Grafana URL, auth type, feature flags, etc.) are fetched from `/api/config/data` at startup and stored in `localStorage` under `systemSettings`. Access them with `getSystemSetting('KEY')` from `services/configData.ts`.

### Frontend state management
- Server state: `@tanstack/react-query` (v5)
- No global client state library; React context used sparingly (Alert, Config contexts)
- Forms: Formik + Yup validation; JSON forms via `@rjsf/mui`

## Environment Variables

All backend config lives in `src/shared/resources/appConfig.ts`. Key variables:

| Variable | Default | Purpose |
|---|---|---|
| `AUTHENTICATION_TYPE` | `basic` | `basic` or `keycloak` |
| `PORT` | `3000` | Server port |
| `SESSION_SECRET` | — | Required for session signing |
| `OBS_API_URL` | `localhost:4000` | Obsrv API upstream |
| `CONFIG_API_URL` | `localhost:4000` | Config API upstream |
| `SYSTEM_API_URL` | `localhost:4002` | System API upstream |
| `PROMETHEUS_URL` | `localhost:9090` | Prometheus upstream |
| `GRAFANA_URL` | `localhost:8000` | Grafana URL (sent to frontend) |
| `SUPERSET_URL` | `localhost:8088` | Superset URL (sent to frontend) |
| `KEYCLOAK_SERVER_URL` | `localhost:8080` | Keycloak server |

## Database

PostgreSQL is used for session storage (`user_session` table via `connect-pg-simple`) and user data. Connection is configured in `src/shared/databases/postgres.ts`. DB migration scripts are in `dbScripts/`.
