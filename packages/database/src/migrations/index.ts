import { Init1797840000000 } from './1797840000000-init'

import type { MigrationInterface } from 'typeorm'

/** Every migration, oldest first; `db:migrate:generate` appends to this list */
export const migrations: (new () => MigrationInterface)[] = [Init1797840000000]

import { MarketplacePhase11797844870427 } from './1797844870427-marketplace-phase1'
migrations.push(MarketplacePhase11797844870427)

import { MarketplaceReconcile1797862530295 } from './1797862530295-marketplace-reconcile'
migrations.push(MarketplaceReconcile1797862530295)

import { MarketplaceSyncRequest1797865200000 } from './1797865200000-marketplace-sync-request'
migrations.push(MarketplaceSyncRequest1797865200000)
