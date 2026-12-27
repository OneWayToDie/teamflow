#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/8ce64114473b94171c28a9d2285b0659a53f59439824def706f6cc801fd933a0/contract';
import endContract from '../../snapshots/8ce64114473b94171c28a9d2285b0659a53f59439824def706f6cc801fd933a0/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/e0027e9d132ba17f964832aeacb5d50f998a6c1b2feec2a8d84298018894a945/contract';
import startContract from '../../snapshots/e0027e9d132ba17f964832aeacb5d50f998a6c1b2feec2a8d84298018894a945/contract.json' with { type: 'json' };
import {
  Migration,
  MigrationCLI,
  checkExpression,
  col,
  fn,
  primaryKey,
  sql,
} from '@prisma/orm-postgres/migration';
import postgres from '@prisma/orm-postgres/runtime';
import { contractFromJson } from '@prisma/orm-postgres/static';

// Конструктор SQL-планов поверх end-контракта (без подключения к БД).
const { sql: db } = postgres({ contract: contractFromJson<End>(endContract) });

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.createTable({
        schema: 'public',
        table: 'Grant',
        columns: [
          col('boardId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('role', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('userId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'Grant_role_check_85cb51bf',
            sql`"role" IN ('OWNER', 'ADMIN', 'MEMBER', 'VIEWER')`,
          ),
        ],
      }),
      this.addColumn({
        schema: 'public',
        table: 'Board',
        column: col('visibility', 'text', { codecRef: { codecId: 'pg/text@1' } }),
      }),
      this.dataTransform(this.endContract, 'backfill-Board-visibility', {
        backfillsColumn: { schema: 'public', table: 'Board', column: 'visibility' },
        check: () =>
          db.public.Board.select('id').where((f, fns) => fns.eq(f.visibility, null)).limit(1),
        run: () =>
          db.public.Board
            .update({ visibility: 'ORG' })
            .where((f, fns) => fns.eq(f.visibility, null)),
      }),
      this.setNotNull({ schema: 'public', table: 'Board', column: 'visibility' }),
      this.addCheckConstraint({
        schema: 'public',
        table: 'Board',
        constraint: 'Board_visibility_check_af32fa04',
        expression: sql`"visibility" IN ('PRIVATE', 'ORG', 'RESTRICTED')`,
      }),
      this.addUnique({
        schema: 'public',
        table: 'Grant',
        constraint: 'Grant_boardId_userId_key',
        columns: ['boardId', 'userId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Grant',
        index: 'Grant_boardId_idx_74a7b59d',
        columns: ['boardId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Grant',
        index: 'Grant_userId_idx_a489d58a',
        columns: ['userId'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'Grant',
        foreignKey: {
          name: 'Grant_boardId_fkey',
          columns: ['boardId'],
          references: { schema: 'public', table: 'Board', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'Grant',
        foreignKey: {
          name: 'Grant_userId_fkey',
          columns: ['userId'],
          references: { schema: 'public', table: 'User', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
