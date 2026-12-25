#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/1888669a45f12eb6a05688ae44b8368c208eb0cf4ea845e9d9b64d985f335ff1/contract';
import endContract from '../../snapshots/1888669a45f12eb6a05688ae44b8368c208eb0cf4ea845e9d9b64d985f335ff1/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/5cf431adbd97b376c7c0b9badfc55b379b273ad6e246bffac9db6870c4482169/contract';
import startContract from '../../snapshots/5cf431adbd97b376c7c0b9badfc55b379b273ad6e246bffac9db6870c4482169/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.addColumn({
        schema: 'public',
        table: 'User',
        column: col('passwordHash', 'text', { codecRef: { codecId: 'pg/text@1' } }),
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
