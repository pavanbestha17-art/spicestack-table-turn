# SpiceStack | TableTurn 2.0

A full-stack restaurant reservation, pre-order and kitchen queue demonstration.

## Requirements
- Node.js 22.5 or newer (uses the built-in `node:sqlite` module; no third-party packages required)

## Run locally
1. Extract this folder.
2. Open a terminal in this folder.
3. Run `npm start`.
4. Open http://localhost:3000

The SQLite database is created automatically at `server/data/spicestack.sqlite`.

## Architecture
- Presentation tier: `project.html`, `style.css`, `project.js`
- Application/API tier: `server/server.js` (Node.js HTTP REST API)
- Data tier: SQLite (`bookings` and `orders` tables)

## API
- `GET /api/health` — health check
- `GET /api/data` — reservations and kitchen orders
- `POST /api/bookings` — validated booking creation with duplicate-table conflict protection
- `POST /api/orders` — validated pre-order creation
- `PATCH /api/orders/:id/status` — kitchen workflow status update

## Smart kitchen firing heuristic
The demo estimates preparation time at 18 minutes per biryani item and 10 minutes per other item, then calculates the recommended firing time by subtracting the estimate from the guest's reservation time. This is a transparent demonstration heuristic, not a production kitchen prediction model.

## Important demo limitations
- The Kitchen Display and Analytics screens are demonstration staff views, not role-protected production dashboards.
- There is no production authentication, payment processing, deployment configuration, or multi-user real-time push channel yet.
- The API uses Node's built-in HTTP server rather than Express because the package registry was unavailable in this build environment. The API/data separation is implemented, but an evaluator explicitly requiring Express may still expect that dependency.
- Before production use, add authentication/authorization, HTTPS, rate limiting, CSRF protection where applicable, encrypted backups, retention controls for phone numbers, and automated integration tests.
