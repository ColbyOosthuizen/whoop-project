// Runtime migration runner for production — no drizzle-kit/devDependencies needed.
// Usage: DATABASE_URL=/path/to/app.db node scripts/migrate.js
import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import { migrate } from 'drizzle-orm/better-sqlite3/migrator';

const url = process.env.DATABASE_URL;
if (!url) throw new Error('DATABASE_URL is not set');

const db = drizzle(new Database(url));
migrate(db, { migrationsFolder: new URL('../drizzle', import.meta.url).pathname });
console.log('Migrations applied.');
