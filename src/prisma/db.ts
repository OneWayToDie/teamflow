import 'dotenv/config';
import postgres from '@prisma/orm-postgres/runtime';
import { contractFromJson } from '@prisma/orm-postgres/static';
import type { SqlMiddleware } from '@prisma/orm-postgres/family-runtime';
import type { Contract } from './contract.d.js';
import contractJson from './contract.json' with { type: 'json' };

export const contract = contractFromJson<Contract>(contractJson);

const statementSql = Symbol('teamflow.statement.sql');

export const sqlLogger: SqlMiddleware = {
  name: 'sql-logger',
  familyId: 'sql',
  beforeEncode(plan, ctx) {
    ctx.state(statementSql)['sql'] = plan.sql;
  },
  async activityEnded(activity, _result, ctx) {
    if (activity.kind !== 'statement') return;
    const sql = ctx.state(statementSql)['sql'];
    if (typeof sql === 'string') {
      console.log(`[SQL] ${sql}`);
    }
  },
};

function createDb() {
  return postgres({
    contract,
    url: process.env['DATABASE_URL']!,
    middleware: [sqlLogger],
  });
}

type Db = ReturnType<typeof createDb>;

// Next.js dev reloads modules on hot reload (HMR). Without caching the client on
// globalThis, every reload would create a new pg.Pool and leak connections.
const globalForDb = globalThis as typeof globalThis & {
  __teamflowDb?: Db;
};

export const db = globalForDb.__teamflowDb ?? createDb();

if (process.env.NODE_ENV !== 'production') {
  globalForDb.__teamflowDb = db;
}
