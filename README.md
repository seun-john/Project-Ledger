# Project Ledger

Project Ledger is a local-first project pipeline for independent consultants, small studios, and service teams. It keeps project stages, deadlines, fees, payments, balances, and notes together in one focused workspace.

The app is white-label by design: a first-run setup screen lets each installation choose its company name, logo, currency, precision, and pipeline stages. Business data stays in a local SQLite file.

## Features

- Kanban and sortable list views
- Configurable pipeline stages with rename, add, remove, and reorder controls
- Project health indicators for upcoming and overdue deadlines
- Fee, payment, outstanding balance, and overpayment tracking
- Configurable currency symbol, code, decimal display, and minor-unit storage
- Exact rescaling of saved amounts when the minor-unit factor changes (lossy changes are refused)
- First-run onboarding plus an always-available Settings screen
- Company name and uploaded or URL-based logo branding
- Project notes, client contact details, and CSV export of projects and of every payment
- Light, dark, and system theme modes
- Local SQLite storage with no hosted account required
- Optional fictional demo data using reserved `example.invalid` addresses

## Tech stack

- Next.js 15 and React 19
- TypeScript
- Prisma ORM
- SQLite
- Zod validation
- Plain CSS with responsive light and dark themes

## Requirements

- Windows, macOS, or Linux
- Node.js 20 or newer
- npm (included with Node.js)

## Quick start

```bash
git clone https://github.com/seun-john/Project-Ledger.git
cd Project-Ledger
cp .env.example .env
npm install
npm run setup
npm run dev
```

Open [http://127.0.0.1:3000](http://127.0.0.1:3000). The first-run screen will ask for your company, logo, currency, and pipeline.

On Windows, you can instead double-click `Start Project Ledger.bat`. The launcher uses its own folder automatically, creates `.env`, installs missing dependencies, prepares a fresh database, makes a production build the first time, and opens the app in your default browser. Node.js is still required for this launcher. After updating the app, delete the `.next` folder so the launcher rebuilds it.

### Load fictional demo data

After setup, run:

```bash
npm run db:seed:demo
```

The demo records use labels such as “Sample Client A” and email addresses under the reserved `example.invalid` domain. The command will not add demo projects to a database that already contains projects.

## Available commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the development server (this computer only, 127.0.0.1) |
| `npm run build` | Create a production build |
| `npm start` | Run the production build (this computer only, 127.0.0.1) |
| `npm test` | Run the unit tests with Node’s built-in test runner |
| `npm run setup` | Generate Prisma, create the SQLite database, and seed default stages |
| `npm run db:seed:demo` | Add fictional sample projects to an empty project database |
| `npm run typecheck` | Check the TypeScript code |
| `npm run db:studio` | Open Prisma’s local database browser |
| `npm run electron:dev` | Start the app in a standalone Electron desktop window |
| `npm run electron:template-db` | Create the empty starter database `prisma/prod.db` for the desktop app |
| `npm run electron:build` | Create the starter database, build Next.js and package a `.exe` Windows installer |

## Local data and backups

When run from source or with the `.bat` launcher, the database is `prisma/dev.db`. The Windows desktop app keeps its database at `%APPDATA%/project-ledger/database.sqlite` instead. Both are excluded from Git and from the installer because they contain real client information. Back up the file while the app is stopped if you need to move an installation.

The desktop app also keeps dated copies in `%APPDATA%/project-ledger/backups`: one per day (the last 14) and one before each version upgrade. To restore, close the app and copy a backup over `database.sqlite`.

**Export payments** downloads every payment (date, amount, method, note) as CSV, alongside the project-level **Export CSV**. CSV files are for spreadsheets and accounting; they are not a full backup and cannot be imported back.

Uploaded logos are stored as data URLs inside the same local database. Remote logo URLs are also supported.

Changing the currency’s minor-unit factor rescales existing stored fees and payments to preserve their major-unit values. The change only goes ahead when every amount converts exactly; for example, switching from `100` to `1` is refused while any payment such as 333.33 has a fractional part, so a paid project can never end up owing a rounding unit. For example, USD normally uses `100` minor units and `2` display decimal places; a zero-decimal currency normally uses `1` and `0`.

Amounts are stored as 32-bit integers in minor units, so the largest fee or payment is 2,147,483,647 minor units (21,474,836.47 at 100 minor units). Larger amounts are refused with a message.

## Environment variables

Copy `.env.example` to `.env`:

```env
DATABASE_URL="file:./dev.db"
```

No API keys or hosted services are required.

## Windows desktop packaging

The app includes an Electron wrapper that allows it to run as a standalone Windows application.

To build the Windows `.exe` installer:
1. Ensure dependencies are installed (`npm install`).
2. Run `npm run electron:build`.

This command creates an empty starter database (`prisma/prod.db`, schema only, no client records), builds the Next.js app, packages Prisma engines, and creates an NSIS Windows installer in the `dist/` directory.

When a user runs the installer, the application is installed like a native program and places a shortcut in the Start Menu and Desktop. On its first launch, it copies the initial database to the user's writable application data folder (`%APPDATA%/project-ledger`). This means the app does not need administrative privileges to modify files in `Program Files`. Your own `prisma/dev.db` and `.env` are never packed into the installer. If the starter database is missing, the app shows a message and does not start.

## Privacy and deployment note

Project Ledger is designed for a trusted local machine. It does not include authentication or multi-user access controls. `npm run dev`, `npm start`, the `.bat` launcher and the desktop app all listen on 127.0.0.1 only, so other devices on the same Wi-Fi cannot reach them, and the server refuses requests addressed to other host names and changes sent from other websites. Do not expose the development or production server directly to the public internet without adding authentication, authorization, HTTPS, and an appropriate deployment database.

## Contributing

Issues and pull requests are welcome. Please run `npm run typecheck` and `npm run build` before submitting a change. Never commit `.env` or files under `prisma/*.db`.

## License

[MIT](LICENSE)
