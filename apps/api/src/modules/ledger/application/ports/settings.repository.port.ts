import type { FeeSettings } from '@/modules/ledger/domain/accounting'

export const SETTINGS_REPOSITORY = Symbol('SETTINGS_REPOSITORY')

/** Platform-wide fee settings (single row) */
export interface SettingsRepository {
  get(): Promise<FeeSettings>
  update(patch: Partial<FeeSettings>): Promise<FeeSettings>
}
