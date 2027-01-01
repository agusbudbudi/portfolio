// The left side of the order detail page: what the order bought, read live
// from the record it points at (product + kit, portfolio review, booking).
// Only called after the caller checked the order is the viewer's (or an admin's).
import { readProduct } from './productStore.js';
import { readKit } from './kitStore.js';
import { readReviewForViewer } from './portfolioReviewStore.js';
import { readBookingById } from './bookingStore.js';
import { readMentorById } from './mentorStore.js';
import { kitAvailableFrom } from '../../src/lib/kitValidation.js';
import type { Order, OrderItem } from '../../src/types/commerce.js';

export async function readOrderItem(order: Order, nowMs = Date.now()): Promise<OrderItem | null> {
  if (order.refType === 'portfolio_review' && order.refId) {
    // Read as the buyer: the order belongs to them, and admins see the same facts.
    const review = await readReviewForViewer(order.refId, { userId: order.userId, isAdmin: false, mentorId: null });
    if (!review) return null;
    return {
      kind: 'portfolio_review',
      reviewId: review.id,
      projectTitle: review.projectTitle,
      appName: review.product,
      mentorName: review.mentorName,
      mentorAvatar: review.mentorAvatar ?? null,
      reviewStatus: review.status,
      slaDueAt: review.slaDueAt,
      reviewedAt: review.reviewedAt,
      paymentMethodName: review.paymentMethod?.name ?? null,
      paymentSubmittedAt: review.paymentSubmittedAt,
      paymentRejectReason: review.paymentRejectReason,
    };
  }

  if (order.refType === 'booking' && order.refId) {
    const booking = await readBookingById(order.refId);
    if (!booking || booking.menteeUserId !== order.userId) return null;
    const mentor = await readMentorById(booking.mentorId);
    return {
      kind: 'booking',
      bookingId: booking.id,
      date: booking.date,
      time: booking.time,
      mentorName: mentor?.name ?? booking.mentorId,
      mentorAvatar: mentor?.avatar ?? null,
      topics: booking.topics,
      notes: booking.notes ?? '',
      bookingStatus: booking.status,
    };
  }

  if (order.fulfillment !== 'digital_delivery') return null;
  const product = await readProduct(order.productId);
  if (!product) return null;
  const kit = product.kitId ? await readKit(product.kitId) : null;
  const openKit = kit && kit.status !== 'draft' ? kit : null;
  return {
    kind: 'digital',
    productSlug: product.status === 'active' ? product.slug : null,
    subheadline: product.content.subheadline ?? null,
    includes: product.content.includes ?? [],
    cover: product.content.images?.[0] ?? null,
    kitSlug: openKit?.slug ?? null,
    kitAvailableFrom: openKit ? kitAvailableFrom(product.deliveryDate, nowMs) : null,
  };
}
