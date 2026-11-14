import * as auth from './auth'
import * as carts from './carts'
import * as cartItems from './cartItems'
import * as categories from './categories'
import * as orderItems from './orderItems'
import * as orders from './orders'
import * as products from './products'
import * as reservations from './reservations'
import * as roles from './roles'
import * as users from './users'

export { ApiError, isApiError } from './http'
export { API_BASE_URL } from './config'
export {
  clearSession,
  getAccessToken,
  getStoredUser,
  isAuthenticated,
  isSessionExpired,
  setStoredUser,
} from './session'
export * from './types'

/** Типизированный клиент всех эндпоинтов бэкенда. */
export const api = {
  auth,
  products,
  categories,
  roles,
  users,
  carts,
  cartItems,
  orders,
  orderItems,
  reservations,
}
