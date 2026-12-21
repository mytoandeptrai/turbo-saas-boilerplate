import { BusinessStatus } from '@/modules/merchant/domain/enums/business-status.enum'
import { OperatorSuspensionError, SmartAccountExistsError } from '@/modules/merchant/domain/errors'
import { BusinessRegisteredEvent } from '@/modules/merchant/domain/events/business-registered.event'
import { BusinessStatusChangedEvent } from '@/modules/merchant/domain/events/business-status-changed.event'
import { BaseAggregateRoot } from '@/shared-kernel/domain/base-aggregate-root'

export interface BusinessProps {
  id: string
  ownerId: string
  signetBusinessId: string
  merchantId: string
  name: string
  slug: string
  description: string
  category: string
  isCompany: boolean
  status: BusinessStatus
  smartAccounts: Record<string, string>
  createdAt: Date
}

export type BusinessRegistration = Pick<
  BusinessProps,
  | 'id'
  | 'ownerId'
  | 'signetBusinessId'
  | 'merchantId'
  | 'name'
  | 'slug'
  | 'description'
  | 'category'
  | 'smartAccounts'
>

/** A merchant business: the tenant that owns products and receives payments */
export class Business extends BaseAggregateRoot {
  readonly #id: string
  readonly #ownerId: string
  readonly #signetBusinessId: string
  readonly #merchantId: string
  #name: string
  readonly #slug: string
  #description: string
  #category: string
  readonly #isCompany: boolean
  #status: BusinessStatus
  #smartAccounts: Record<string, string>
  readonly #createdAt: Date

  private constructor(props: BusinessProps) {
    super()
    this.#id = props.id
    this.#ownerId = props.ownerId
    this.#signetBusinessId = props.signetBusinessId
    this.#merchantId = props.merchantId
    this.#name = props.name
    this.#slug = props.slug
    this.#description = props.description
    this.#category = props.category
    this.#isCompany = props.isCompany
    this.#status = props.status
    this.#smartAccounts = { ...props.smartAccounts }
    this.#createdAt = props.createdAt
  }

  /** A new business waits for admin approval before it can list products */
  static register(registration: BusinessRegistration): Business {
    const business = new Business({
      ...registration,
      isCompany: false,
      status: BusinessStatus.PENDING,
      createdAt: new Date(),
    })
    business.addDomainEvent(new BusinessRegisteredEvent(business.id, business.ownerId))
    return business
  }

  static reconstitute(props: BusinessProps): Business {
    return new Business(props)
  }

  get id(): string {
    return this.#id
  }

  get ownerId(): string {
    return this.#ownerId
  }

  get signetBusinessId(): string {
    return this.#signetBusinessId
  }

  get merchantId(): string {
    return this.#merchantId
  }

  get name(): string {
    return this.#name
  }

  get slug(): string {
    return this.#slug
  }

  get description(): string {
    return this.#description
  }

  get category(): string {
    return this.#category
  }

  get isCompany(): boolean {
    return this.#isCompany
  }

  get status(): BusinessStatus {
    return this.#status
  }

  get smartAccounts(): Record<string, string> {
    return { ...this.#smartAccounts }
  }

  get createdAt(): Date {
    return this.#createdAt
  }

  get isActive(): boolean {
    return this.#status === BusinessStatus.ACTIVE
  }

  isOwnedBy(userId: string): boolean {
    return this.#ownerId === userId
  }

  updateProfile(profile: { name?: string; description?: string; category?: string }): void {
    this.#name = profile.name ?? this.#name
    this.#description = profile.description ?? this.#description
    this.#category = profile.category ?? this.#category
  }

  /** One smart account per network; it becomes the pay_to of every product */
  addSmartAccount(network: string, address: string): void {
    if (this.#smartAccounts[network]) throw new SmartAccountExistsError(network)
    this.#smartAccounts = { ...this.#smartAccounts, [network]: address }
  }

  /** Approves a pending business or reinstates a suspended one */
  activate(): void {
    this.#moveTo(BusinessStatus.ACTIVE)
  }

  suspend(): void {
    if (this.#isCompany) throw new OperatorSuspensionError()
    this.#moveTo(BusinessStatus.SUSPENDED)
  }

  #moveTo(status: BusinessStatus): void {
    if (this.#status === status) return
    this.addDomainEvent(new BusinessStatusChangedEvent(this.#id, this.#status, status))
    this.#status = status
  }
}
