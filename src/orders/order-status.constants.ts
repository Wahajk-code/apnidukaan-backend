import { OrderStatus } from '@prisma/client';

export const ORDER_STATUS_SEQUENCE: OrderStatus[] = [
  OrderStatus.pending,
  OrderStatus.processing,
  OrderStatus.shipped,
  OrderStatus.delivered,
];

const FORWARD_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  pending: [OrderStatus.processing, OrderStatus.cancelled],
  processing: [OrderStatus.shipped],
  shipped: [OrderStatus.delivered],
  delivered: [],
  cancelled: [],
};

export function canTransition(from: OrderStatus, to: OrderStatus): boolean {
  return FORWARD_TRANSITIONS[from].includes(to);
}

export function buildStatusTimeline(currentStatus: OrderStatus) {
  if (currentStatus === OrderStatus.cancelled) {
    return [{ status: OrderStatus.cancelled, reached: true }];
  }

  const currentIndex = ORDER_STATUS_SEQUENCE.indexOf(currentStatus);
  return ORDER_STATUS_SEQUENCE.map((status, index) => ({
    status,
    reached: index <= currentIndex,
  }));
}
