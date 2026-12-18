# AgencyOS

## Run the full project with Docker

Requirements: Docker Desktop with Docker Compose enabled.

1. From the repository root, copy the example environment file and replace the example database password and both JWT secrets. Keep the database password URL-safe (letters, numbers, `_` or `-`), because Compose uses it in the PostgreSQL connection URL:

   ```powershell
   Copy-Item .env.example .env
   ```

2. Build and start PostgreSQL, the API, and the web app:

   ```powershell
   docker compose up --build -d
   ```

3. Open [http://localhost:3000](http://localhost:3000). The API is available to the web app through the same origin at `/api`; it is not exposed as a separate host port.

Docker applies the auth database schema before starting the API. PostgreSQL data is kept in the `postgres-data` volume across container restarts.

### Common commands

```powershell
docker compose ps
docker compose logs -f
docker compose logs -f backend
docker compose down
```

`docker compose down` stops and removes the containers but preserves database data. To also permanently delete the database volume, use `docker compose down --volumes`.

### Open the app on another device

Find this computer's LAN IP address (for example, `192.168.1.7`) and open `http://192.168.1.7:3000` on the other device. The browser sends API calls to the same host automatically, so no separate CORS or API URL changes are needed. Allow inbound TCP port 3000 in the computer's firewall if prompted.

## Run without Docker

Start PostgreSQL separately, then run the backend from `backend`:

```powershell
npm install
npm run db:migrate
npm run dev
```

Run the frontend from `client` in another terminal:

```powershell
npm install
npm run dev
```

The local Vite frontend uses `http://localhost:4000` for the API by default. Configure `backend/.env` using `backend/.env.example` before starting the backend.
