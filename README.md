# Renewable Buddy admin

The admin dashboard for Renewable Buddy: seed and manage the data behind the app. It is a separate
Next.js app (Next.js 16, React 19, Chakra UI v3, TanStack Query) that talks to the same Go API as
the web app, through its `/v1/admin` endpoints. It runs on port 3001.

You need Node.js 24 and pnpm.

## Running locally

1. Start the API stack. In `../RenewableBuddyServer` run `docker compose up -d`. The compose file
   already trusts `http://localhost:3001` for CORS.
2. Give an account admin access. Either:
   - run `go run ./cmd/simulator -demo` in the server project; the demo account
     (`demo@renewablebuddy.test` / `Demo-solar-2026`) is an admin; or
   - sign up in the web app, then run `make admin email=you@example.com` in the server project. It
     grants `admin:access`, `tariffs:write`, `edocs:read`, `edocs:write` and `metrics:read`, and
     activates the account. (`make admin/local` does the same against a database outside Docker.)
3. Install and run:

   ```sh
   pnpm install
   pnpm dev            # http://localhost:3001
   ```

The app calls `http://localhost:4000/v1` unless `NEXT_PUBLIC_API_URL` says otherwise (compiled in
at build time). Its origin must be in the API's `TRUSTED_CORS_ORIGINS`.

## Pages

| Route | |
|---|---|
| `/login` | Sign in. Accounts without `admin:access` see a "no admin access" page |
| `/` | Counts (users, sign-ups, projects, devices online, readings in the last day, projects with a monitoring board) and the tariff seed |
| `/users` | Search users by name or email |
| `/users/[id]` | Rename, activate or deactivate, set permissions, "Make admin", delete (with their projects and readings) |
| `/projects` | Every project with its owner, tariff, devices and last reading; search by title or owner email, filter by owner (`?owner=`), delete |
| `/tariffs` | Tariff schemes, what 300 kWh a month costs under each, and **Seed official tariffs** |
| `/tariffs/new`, `/tariffs/[id]` | Create a scheme and edit its details (including the stamp per kWh and the zero-consumption fee) and rates: progressive tiers, or consumption groups with their own tiers and monthly fee. A bill preview prices sample months, 0 kWh included, with the unsaved rates; the API prices them (`POST /v1/tariff-quote`) |
| `/documents` | Energy documents: list, create, edit, delete |

### Seeding tariffs

**Seed official tariffs** calls `POST /v1/admin/seed/tariffs`. It adds EgyptERA's April 2026 tariffs
(residential, commercial, low-voltage irrigation) with their consumption groups, monthly fees,
consumption stamp, zero-consumption fee and the source page. Schemes whose title already exists are skipped, unless "Replace" is ticked, which
resets their dates, source and groups to the official values. The result lists what was created,
updated and skipped. Check the rates against the regulator before relying on them.

### Guard rails

The API enforces these; the dashboard also hides or disables the controls:
- every admin endpoint requires `admin:access`, checked on each request;
- an admin can't deactivate or delete their own account, or remove their own `admin:access`;
- user edits send the record's version, so a change made meanwhile gives a conflict instead of
  being overwritten;
- a tariff scheme that projects use can't be deleted.

Sign-in asks the API for a cookie session: the token lives in an httpOnly cookie that page scripts can't read, and `localStorage` keeps only its expiry. The web app uses the same cookie, so signing in or out of one does the same in the other in the same browser.

## Scripts

| Command | What it does |
|---|---|
| `pnpm dev` | Development server on port 3001 |
| `pnpm build` / `pnpm start` | Production build and server (port 3001) |
| `pnpm typecheck` | TypeScript check |
| `pnpm lint` | oxlint (`.oxlintrc.json`, same rules as the web app) |
| `pnpm test` | Unit tests (Vitest, `tests/`) for the tariff helpers |

CI (`.github/workflows/ci.yml`) runs install, typecheck, lint, test and build. pnpm's version
comes from `packageManager` in `package.json`. Lint uses oxlint because `typescript-eslint`
doesn't support TypeScript 7 yet.

## Code layout

| Path | Contents |
|---|---|
| `app/` | Routes |
| `components/layout/AdminShell.tsx` | Sidebar, sign-out and the admin check |
| `components/tariffs/` | Scheme details form and the tier/group editors |
| `components/ui/` | Chakra provider, toaster, alerts, pager, confirm button |
| `hooks/api.ts` | TanStack Query hooks for every endpoint the dashboard uses |
| `network/` | API client, errors and types |
| `lib/tariff.ts` | Tariff helpers (kind, ranges, money). Prices come from the API's `/v1/tariff-quote` |

The dashboard is in English only; the web app is the part users see in Arabic.

## Docker

```sh
docker build --build-arg NEXT_PUBLIC_API_URL=https://api.example.com/v1 -t renewable-buddy-admin .
docker run -p 3001:3001 renewable-buddy-admin
```

Don't expose the dashboard more widely than you need to: it is only as safe as the admin accounts'
passwords, and the API is the only thing checking permissions.

## License

[MIT](LICENSE)
