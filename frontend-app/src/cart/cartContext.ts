import { createContext } from 'react'
import type { Cart, Order, ProductSummary } from '../api'

export interface CartContextValue {
  cart: Cart | null
  loading: boolean
  error: unknown
  itemCount: number
  total: number
  refresh: () => Promise<void>
  addProduct: (product: ProductSummary, quantity?: number) => Promise<void>
  updateQuantity: (cartItemId: number, quantity: number) => Promise<void>
  removeItem: (cartItemId: number) => Promise<void>
  clear: () => Promise<void>
  checkout: () => Promise<Order>
}

export const CartContext = createContext<CartContextValue | null>(null)
