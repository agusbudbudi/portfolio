import React from 'react';
import type { OrderStatus, ProductFulfillment } from '../../../types/commerce';
import { orderStatusLabel } from '../../../lib/orders';
import StatusBadge, { type StatusBadgeTone } from '../../admin/components/shared/StatusBadge';

const TONE: Record<OrderStatus, StatusBadgeTone> = {
  awaiting_payment: 'amber',
  payment_submitted: 'amber',
  payment_rejected: 'red',
  paid: 'violet',
  fulfilled: 'emerald',
  expired: 'slate',
  cancelled: 'slate',
  refunded: 'slate',
};

/** `fulfillment` adjusts the label for mirrored orders (a mentoring booking has no payment step). */
const OrderStatusChip: React.FC<{ status: OrderStatus; fulfillment?: ProductFulfillment }> = ({ status, fulfillment = 'digital_delivery' }) => (
  <StatusBadge tone={TONE[status]} className="whitespace-nowrap">{orderStatusLabel({ status, fulfillment })}</StatusBadge>
);

export default OrderStatusChip;
