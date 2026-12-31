import React from 'react';
import type { OrderStatus } from '../../../types/commerce';
import { ORDER_STATUS_LABELS } from '../../../lib/orders';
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

const OrderStatusChip: React.FC<{ status: OrderStatus }> = ({ status }) => (
  <StatusBadge tone={TONE[status]} className="whitespace-nowrap">{ORDER_STATUS_LABELS[status]}</StatusBadge>
);

export default OrderStatusChip;
