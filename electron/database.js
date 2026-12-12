// Prepares the desktop app's SQLite file before Prisma opens it. Kept free of
// Electron imports so it can be unit-tested with plain `node --test`.
const fs = require('fs');
const path = require('path');

const DAILY_PREFIX = 'database-';
const KEEP_DAILY_BACKUPS = 14;

function dateStamp(now) {
  return now.toISOString().slice(0, 10);
}

/**
 * - First run: copy the empty template database. If no template exists, return
 *   an error instead of letting Prisma open an empty file with no tables.
 * - Later runs: keep one dated backup per day (the last 14), and an extra
 *   backup whenever the app version changes, taken before the new version
 *   touches the file.
 */
function prepareDatabase({ userDataPath, templatePaths, appVersion, now = new Date() }) {
  const dbPath = path.join(userDataPath, 'database.sqlite');
  const backupDir = path.join(userDataPath, 'backups');
  const versionFile = path.join(userDataPath, 'app-version.txt');
  const backups = [];

  fs.mkdirSync(userDataPath, { recursive: true });

  if (!fs.existsSync(dbPath)) {
    const template = templatePaths.find((candidate) => fs.existsSync(candidate));
    if (!template) {
      return {
        ok: false,
        dbPath,
        error:
          'The starter database is missing from this installation, so Project Ledger cannot open. ' +
          'Reinstall the app. Developers: run "npm run electron:template-db" (or "npm run electron:build").',
      };
    }
    fs.copyFileSync(template, dbPath);
  } else {
    fs.mkdirSync(backupDir, { recursive: true });

    const previousVersion = fs.existsSync(versionFile) ? fs.readFileSync(versionFile, 'utf8').trim() : '';
    if (previousVersion && previousVersion !== appVersion) {
      const safeVersion = previousVersion.replace(/[^0-9A-Za-z.-]/g, '_');
      const upgradeBackup = path.join(backupDir, `before-upgrade-from-${safeVersion}-${dateStamp(now)}.sqlite`);
      fs.copyFileSync(dbPath, upgradeBackup);
      backups.push(upgradeBackup);
    }

    const daily = path.join(backupDir, `${DAILY_PREFIX}${dateStamp(now)}.sqlite`);
    if (!fs.existsSync(daily)) {
      fs.copyFileSync(dbPath, daily);
      backups.push(daily);
    }

    const dailyBackups = fs
      .readdirSync(backupDir)
      .filter((name) => /^database-\d{4}-\d{2}-\d{2}\.sqlite$/.test(name))
      .sort();
    for (const old of dailyBackups.slice(0, Math.max(0, dailyBackups.length - KEEP_DAILY_BACKUPS))) {
      fs.unlinkSync(path.join(backupDir, old));
    }
  }

  fs.writeFileSync(versionFile, appVersion);
  return { ok: true, dbPath, backups };
}

module.exports = { prepareDatabase, KEEP_DAILY_BACKUPS };
