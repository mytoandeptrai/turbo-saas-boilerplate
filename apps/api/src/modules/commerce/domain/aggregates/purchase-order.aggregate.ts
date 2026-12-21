import { PurchaseOrderStatus } from '@/modules/commerce/domain/enums/purchase-order-status.enum'
import { InvalidOrderTransitionError } from '@/modules/commerce/domain/errors'
import { PurchaseOrderCancelledEvent } from '@/modules/commerce/domain/events/purchase-order-cancelled.event'
import { PurchaseOrderPaidEvent } from '@/modules/commerce/domain/events/purchase-order-paid.event'
import { PurchaseOrderPlacedEvent } from '@/modules/commerce/domain/events/purchase-order-placed.event'
import { BaseAggregateRoot } from '@/shared-kernel/domain/base-aggregate-root'

export interface OrderLine {
  productId: string
  slug: string
  name: string
  quantity: number
  /** Base units, serialised as string inside the JSON column */
  unitPrice: string
}

export interface PurchaseOrderProps {
  id: string
  orderNo: string
  businessId: string
  payer: string
  customerName: string
  customerEmail: string
  shippingAddress: string
  status: PurchaseOrderStatus
  items: OrderLine[]
  /** Base units */
  total: bigint
  txHash: string | null
  createdAt: Date
  updatedAt: Date
}

export type Placement = Pick<
  PurchaseOrderProps,
  'id' | 'orderNo' | 'businessId' | 'payer' | 'customerName' | 'customerEmail' | 'shippingAddress'
>

const TRANSITIONS: Record<PurchaseOrderStatus, readonly PurchaseOrderStatus[]> = {
  [PurchaseOrderStatus.INIT]: [PurchaseOrderStatus.PAYMENT_PENDING, PurchaseOrderStatus.CANCELLED],
  [PurchaseOrderStatus.PAYMENT_PENDING]: [PurchaseOrderStatus.PAID, PurchaseOrderStatus.CANCELLED],
  [PurchaseOrderStatus.PAID]: [PurchaseOrderStatus.SHIPPED],
  [PurchaseOrderStatus.SHIPPED]: [PurchaseOrderStatus.COMPLETED],
  [PurchaseOrderStatus.COMPLETED]: [],
  [PurchaseOrderStatus.CANCELLED]: [],
}

/** An order of physical goods placed with one merchant */
export class PurchaseOrder extends BaseAggregateRoot {
  #props: PurchaseOrderProps
  /** Status in the database; `null` until first saved. Used for compare-and-set. */
  readonly #persistedStatus: PurchaseOrderStatus | null

  private constructor(props: PurchaseOrderProps, persistedStatus: PurchaseOrderStatus | null) {
    super()
    this.#props = props
    this.#persistedStatus = persistedStatus
  }

  /** A new order awaits payment; lines are added before it is saved */
  static place(placement: Placement): PurchaseOrder {
    const now = new Date()
    return new PurchaseOrder(
      {
        ...placement,
        status: PurchaseOrderStatus.PAYMENT_PENDING,
        items: [],
        total: 0n,
        txHash: null,
        createdAt: now,
        updatedAt: now,
      },
      null,
    )
  }

  static reconstitute(props: PurchaseOrderProps): PurchaseOrder {
    return new PurchaseOrder(props, props.status)
  }

  static canTransition(from: PurchaseOrderStatus, to: PurchaseOrderStatus): boolean {
    return TRANSITIONS[from].includes(to)
  }

  get id(): string {
    return this.#props.id
  }

  get orderNo(): string {
    return this.#props.orderNo
  }

  get businessId(): string {
    return this.#props.businessId
  }

  get payer(): string {
    return this.#props.payer
  }

  get status(): PurchaseOrderStatus {
    return this.#props.status
  }

  get total(): bigint {
    return this.#props.total
  }

  get items(): OrderLine[] {
    return this.#props.items.map((item) => ({ ...item }))
  }

  get persistedStatus(): PurchaseOrderStatus | null {
    return this.#persistedStatus
  }

  get isAwaitingPayment(): boolean {
    return this.#props.status === PurchaseOrderStatus.PAYMENT_PENDING
  }

  toProps(): PurchaseOrderProps {
    return { ...this.#props, items: this.items }
  }

  isPlacedBy(payer: string): boolean {
    return this.#props.payer === payer
  }

  addLine(line: {
    productId: string
    slug: string
    name: string
    quantity: number
    unitPrice: bigint
  }): void {
    this.#props = {
      ...this.#props,
      items: [...this.#props.items, { ...line, unitPrice: line.unitPrice.toString() }],
      total: this.#props.total + line.unitPrice * BigInt(line.quantity),
    }
  }

  /** Called once every line is added */
  confirm(): void {
    this.addDomainEvent(new PurchaseOrderPlacedEvent(this.id, this.businessId, this.total))
  }

  markPaid(txHash: string | null): void {
    this.#moveTo(PurchaseOrderStatus.PAID)
    this.#props = { ...this.#props, txHash }
    this.addDomainEvent(new PurchaseOrderPaidEvent(this.id, this.businessId, this.total))
  }

  /** Only an order that is still awaiting payment can be cancelled by the buyer */
  cancel(): void {
    if (!this.isAwaitingPayment) {
      throw new InvalidOrderTransitionError(this.status, PurchaseOrderStatus.CANCELLED)
    }
    this.#moveTo(PurchaseOrderStatus.CANCELLED)
    this.addDomainEvent(new PurchaseOrderCancelledEvent(this.id, this.businessId, this.total))
  }

  /** Fulfilment steps a merchant may take: paid → shipped → completed */
  advanceTo(status: PurchaseOrderStatus.SHIPPED | PurchaseOrderStatus.COMPLETED): void {
    this.#moveTo(status)
  }

  #moveTo(status: PurchaseOrderStatus): void {
    if (!PurchaseOrder.canTransition(this.status, status)) {
      throw new InvalidOrderTransitionError(this.status, status)
    }
    this.#props = { ...this.#props, status }
  }
}
