/**
 * Типы, повторяющие DTO бэкенда (backend/Models/DTOs).
 * Даты приходят строками ISO 8601, enum ReservationStatus — числом.
 */

export type IsoDateTime = string

/** Формат ошибок ASP.NET Core (ProblemDetails / ValidationProblemDetails). */
export interface ProblemDetails {
  type?: string
  title?: string
  status?: number
  detail?: string
  instance?: string
  errors?: Record<string, string[]>
}

/** Ответ списков: элементы + общее количество из заголовка X-Total-Count. */
export interface PagedResponse<T> {
  items: T[]
  totalCount: number | null
}

// ---------------------------------------------------------------------------
// Аутентификация
// ---------------------------------------------------------------------------

export interface LoginRequest {
  userName: string
  password: string
}

export interface RegisterRequest {
  userName: string
  email: string
  password: string
}

export interface AuthUser {
  id: number
  userName: string
  email: string
  role: string
}

export interface AuthResponse {
  accessToken: string
  tokenType: string
  expiresAtUtc: IsoDateTime
  user: AuthUser
}

// ---------------------------------------------------------------------------
// Товары
// ---------------------------------------------------------------------------

export interface ProductSummary {
  idProduct: number
  name: string
  price: number
  stockQuantity: number
  categoryId: number
  image: string | null
}

export interface Product extends ProductSummary {
  description: string | null
  category: CategorySummary | null
}

export interface CreateProductRequest {
  name: string
  description?: string | null
  price: number
  stockQuantity: number
  categoryId: number
  image?: string | null
}

export interface UpdateProductRequest {
  name: string
  description?: string | null
  price: number
  stockQuantity: number
  categoryId: number
  image?: string | null
}

export interface PatchProductRequest {
  name?: string
  description?: string | null
  price?: number
  stockQuantity?: number
  categoryId?: number
  image?: string | null
}

// ---------------------------------------------------------------------------
// Категории
// ---------------------------------------------------------------------------

export interface CategorySummary {
  idCategory: number
  name: string
}

export interface Category extends CategorySummary {
  products: ProductSummary[]
}

export interface CreateCategoryRequest {
  name: string
}

export interface UpdateCategoryRequest {
  name: string
}

export interface PatchCategoryRequest {
  name?: string
}

// ---------------------------------------------------------------------------
// Роли
// ---------------------------------------------------------------------------

export interface RoleSummary {
  idRole: number
  name: string
}

export interface Role extends RoleSummary {
  users: UserSummary[]
}

export interface CreateRoleRequest {
  name: string
}

export interface UpdateRoleRequest {
  name: string
}

export interface PatchRoleRequest {
  name?: string
}

// ---------------------------------------------------------------------------
// Пользователи
// ---------------------------------------------------------------------------

export interface UserSummary {
  idUser: number
  userName: string
  email: string
  isActive: boolean
}

export interface User {
  idUser: number
  userName: string
  email: string
  roleId: number
  isActive: boolean
  role: RoleSummary | null
  orders: OrderSummary[]
  carts: CartSummary[]
}

export interface CreateUserRequest {
  userName: string
  email: string
  password: string
  roleId: number
  isActive: boolean
}

export interface UpdateUserRequest {
  userName: string
  email: string
  password?: string | null
  roleId: number
  isActive: boolean
}

export interface PatchUserRequest {
  userName?: string
  email?: string
  password?: string
  roleId?: number
  isActive?: boolean
}

// ---------------------------------------------------------------------------
// Корзины
// ---------------------------------------------------------------------------

export interface CartSummary {
  idCart: number
  userId: number
}

export interface Cart extends CartSummary {
  user: UserSummary | null
  cartItems: CartItem[]
}

export interface CreateCartRequest {
  userId: number
}

export interface UpdateCartRequest {
  userId: number
}

export interface PatchCartRequest {
  userId?: number
}

// ---------------------------------------------------------------------------
// Позиции корзины
// ---------------------------------------------------------------------------

export interface CartItem {
  idCartItem: number
  cartId: number
  productId: number
  quantity: number
  product: ProductSummary | null
}

export interface CreateCartItemRequest {
  cartId: number
  productId: number
  quantity: number
}

export interface UpdateCartItemRequest {
  cartId: number
  productId: number
  quantity: number
}

export interface PatchCartItemRequest {
  cartId?: number
  productId?: number
  quantity?: number
}

// ---------------------------------------------------------------------------
// Заказы
// ---------------------------------------------------------------------------

export interface OrderSummary {
  idOrder: number
  userId: number
  orderDate: IsoDateTime | null
}

export interface Order extends OrderSummary {
  user: UserSummary | null
  orderItems: OrderItem[]
}

export interface CreateOrderRequest {
  userId: number
}

export interface UpdateOrderRequest {
  userId: number
  orderDate: IsoDateTime | null
}

export interface PatchOrderRequest {
  userId?: number
  orderDate?: IsoDateTime | null
}

// ---------------------------------------------------------------------------
// Позиции заказа
// ---------------------------------------------------------------------------

export interface OrderItem {
  idCartItem: number
  orderId: number
  productId: number
  quantity: number
  price: number
  product: ProductSummary | null
}

export interface CreateOrderItemRequest {
  orderId: number
  productId: number
  quantity: number
  price: number
}

export interface UpdateOrderItemRequest {
  orderId: number
  productId: number
  quantity: number
  price: number
}

export interface PatchOrderItemRequest {
  orderId?: number
  productId?: number
  quantity?: number
  price?: number
}

// ---------------------------------------------------------------------------
// Резервирования
// ---------------------------------------------------------------------------

/** ReservationStatus на бэкенде сериализуется числом. */
export const ReservationStatus = {
  Active: 1,
  Cancelled: 2,
} as const

export type ReservationStatus =
  (typeof ReservationStatus)[keyof typeof ReservationStatus]

export interface Reservation {
  idReservation: number
  productId: number
  userId: number
  orderId: number | null
  quantity: number
  reservedAt: IsoDateTime
  closedAt: IsoDateTime | null
  status: ReservationStatus
  product: ProductSummary | null
  user: UserSummary | null
  order: OrderSummary | null
}

export interface CreateReservationRequest {
  productId: number
  userId: number
  orderId?: number | null
  quantity: number
}
