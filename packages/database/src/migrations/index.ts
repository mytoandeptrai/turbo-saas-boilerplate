import { Init1797840000000 } from './1797840000000-init'

import type { MigrationInterface } from 'typeorm'

/** Every migration, oldest first; `db:migrate:generate` appends to this list */
export const migrations: (new () => MigrationInterface)[] = [Init1797840000000]
