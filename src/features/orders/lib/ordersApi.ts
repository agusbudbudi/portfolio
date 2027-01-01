// Fetch wrappers for /api/orders and /api/products (api/_endpoints/orders.ts, products.ts).
import { ApiError, ConflictError, UnauthorizedError } from '../../../lib/adminApi';
import { fetchProofFile, fileToBase64, type PaymentProofFile } from '../../portfolio-review/lib/portfolioReviewApi';
import type { AdminOrder, InterviewWindow, Order, OrderDetail, OrderStatus, Product, PublicProduct } from '../../../types/commerce';
import type { SaleState } from '../../../lib/orders';
import type { ReviewPaymentMethod } from '../../../types/portfolioReview';
import { invalidateOrderData } from './orderCache';

async function request<T>(url: string, token: string | null, init: RequestInit = {}, fallback = 'Terjadi kesalahan.'): Promise<T> {
  const res = await fetch(url, {
    cache: 'no-store',
    ...init,
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(init.body ? { 'Content-Type': 'application/json' } : {}),
      ...(init.headers ?? {}),
    },
  });
  if (res.status === 401) throw new UnauthorizedError();
  if (!res.ok) {
    let payload: { message?: string; error?: string; errors?: string[]; current?: unknown } = {};
    try { payload = await res.json(); } catch { /* not JSON */ }
    if (res.status === 409 && payload.error === 'conflict') throw new ConflictError(payload.current);
    throw new ApiError(res.status, payload.message || payload.errors?.join(' ') || `${fallback} (HTTP ${res.status})`, payload.errors, payload.error);
  }
  return res.json() as Promise<T>;
}

// ---- products ----------------------------------------------------------------

export type ProductPage = PublicProduct & { saleState: SaleState };

export async function fetchProducts(offer?: string): Promise<PublicProduct[]> {
  const body = await request<{ products: PublicProduct[] }>(`/api/products${offer ? `?offer=${encodeURIComponent(offer)}` : ''}`, null, { cache: 'default' }, 'Gagal memuat produk');
  return body.products;
}

/** Public product (edge-cached). An admin who gets a 404 retries as a draft preview (personal, uncached). */
export async function fetchProduct(slug: string, token: string | null, isAdmin = false): Promise<ProductPage> {
  try {
    return await request<ProductPage>(`/api/products/${encodeURIComponent(slug)}`, null, { cache: 'default' }, 'Gagal memuat produk');
  } catch (err) {
    if (!token || !isAdmin) throw err;
    return request(`/api/products/${encodeURIComponent(slug)}?preview=1&t=${Date.now()}`, token, {}, 'Gagal memuat produk');
  }
}

// ---- buyer -------------------------------------------------------------------

export async function fetchMyOrders(token: string): Promise<Order[]> {
  const body = await request<{ orders: Order[] }>(`/api/orders?t=${Date.now()}`, token, {}, 'Gagal memuat pesanan');
  return body.orders;
}

export function fetchOrder(id: string, token: string): Promise<OrderDetail> {
  return request(`/api/orders/${encodeURIComponent(id)}?t=${Date.now()}`, token, {}, 'Gagal memuat pesanan');
}

export async function fetchOrderForProduct(productId: string, token: string): Promise<OrderDetail | null> {
  const body = await request<{ order: OrderDetail | null }>(`/api/orders/product/${encodeURIComponent(productId)}?t=${Date.now()}`, token, {}, 'Gagal memuat pesanan');
  return body.order;
}

/** Resolves after the write, with Pesanan marked stale so the next screen refetches. */
async function invalidating<T>(p: Promise<T>): Promise<T> {
  const value = await p;
  invalidateOrderData();
  return value;
}

export function createOrder(input: { productId: string; variantKey?: string; interviewWindow?: InterviewWindow; source?: string }, token: string): Promise<OrderDetail> {
  return invalidating(request('/api/orders', token, {
    method: 'POST',
    body: JSON.stringify({
      productId: input.productId,
      variantKey: input.variantKey ?? '',
      details: input.interviewWindow ? { interviewWindow: input.interviewWindow } : {},
      source: input.source,
    }),
  }, 'Gagal membuat pesanan'));
}

export async function fetchPaymentMethods(token: string): Promise<ReviewPaymentMethod[]> {
  const body = await request<{ methods: ReviewPaymentMethod[] }>('/api/orders/payment-methods', token, {}, 'Gagal memuat metode pembayaran');
  return body.methods;
}

export async function uploadOrderProof(id: string, methodId: string, file: File, sender: string, token: string): Promise<OrderDetail> {
  const dataBase64 = await fileToBase64(file);
  return invalidating(request(`/api/orders/${encodeURIComponent(id)}/payment`, token, {
    method: 'PUT',
    body: JSON.stringify({ methodId, contentType: file.type, dataBase64, sender }),
  }, 'Gagal mengunggah bukti'));
}

export function cancelOrder(id: string, token: string): Promise<OrderDetail> {
  return invalidating(request(`/api/orders/${encodeURIComponent(id)}/cancel`, token, { method: 'POST' }, 'Gagal membatalkan'));
}

export function fetchOrderProof(orderId: string, paymentId: string, token: string): Promise<PaymentProofFile> {
  return fetchProofFile(`/api/orders/${encodeURIComponent(orderId)}/payments/${encodeURIComponent(paymentId)}/proof`, token, orderId);
}

// ---- admin -------------------------------------------------------------------

export async function fetchAdminOrders(token: string, filter: { product?: string; status?: OrderStatus } = {}): Promise<AdminOrder[]> {
  const q = new URLSearchParams({ t: String(Date.now()) });
  if (filter.product) q.set('product', filter.product);
  if (filter.status) q.set('status', filter.status);
  const body = await request<{ orders: AdminOrder[] }>(`/api/orders/admin?${q}`, token, {}, 'Gagal memuat pesanan');
  return body.orders;
}

export function fetchAdminOrder(id: string, token: string): Promise<OrderDetail> {
  return request(`/api/orders/admin/${encodeURIComponent(id)}?t=${Date.now()}`, token, {}, 'Gagal memuat pesanan');
}

export type AdminOrderAction = 'confirm' | 'reject' | 'refund' | 'deliver';

export function adminOrderAction(id: string, action: AdminOrderAction, token: string, payload: { reason?: string; note?: string } = {}): Promise<OrderDetail> {
  return request(`/api/orders/admin/${encodeURIComponent(id)}/${action}`, token, { method: 'POST', body: JSON.stringify(payload) }, 'Aksi gagal');
}

export async function fetchAdminProducts(token: string): Promise<Product[]> {
  const body = await request<{ products: Product[] }>(`/api/products/admin?t=${Date.now()}`, token, {}, 'Gagal memuat produk');
  return body.products;
}

export function saveProduct(product: Product, token: string): Promise<Product> {
  return request(`/api/products/admin/${encodeURIComponent(product.id)}`, token, {
    method: 'PUT',
    headers: { 'x-product-updated-at': product.updatedAt },
    body: JSON.stringify(product),
  }, 'Gagal menyimpan produk');
}

export function createProduct(input: { type: 'digital' | 'mentoring'; name: string; slug: string; price: number }, token: string): Promise<Product> {
  return request('/api/products/admin', token, { method: 'POST', body: JSON.stringify(input) }, 'Gagal membuat produk');
}
