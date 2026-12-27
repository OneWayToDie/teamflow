#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/1eb04c05675676a5e1bc28945dfd41ad259de5298c57b74e254f1210d43f44ce/contract';
import startContract from '../../snapshots/1eb04c05675676a5e1bc28945dfd41ad259de5298c57b74e254f1210d43f44ce/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/e0027e9d132ba17f964832aeacb5d50f998a6c1b2feec2a8d84298018894a945/contract';
import endContract from '../../snapshots/e0027e9d132ba17f964832aeacb5d50f998a6c1b2feec2a8d84298018894a945/contract.json' with { type: 'json' };
import { Migration, MigrationCLI } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.dropConstraint({
        schema: 'public',
        table: 'Board',
        constraint: 'Board_organizationId_name_key',
      }),
      this.addRequiredColumnToEmptyTable({
        schema: 'public',
        table: 'Board',
        column: 'slug',
        type: 'text',
      }),
      this.addUnique({
        schema: 'public',
        table: 'Board',
        constraint: 'Board_organizationId_slug_key',
        columns: ['organizationId', 'slug'],
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
