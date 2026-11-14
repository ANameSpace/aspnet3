import { useCallback, useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { api } from '../api'
import type { Cart, Order, ProductSummary } from '../api'
import { useAuth } from '../auth/useAuth'
import { CartContext } from './cartContext'
import type { CartContextValue } from './cartContext'

export function CartProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  const [cart, setCart] = useState<Cart | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<unknown>(null)

  const refresh = useCallback(async () => {
    if (!user) {
      setCart(null)
      setError(null)
      setLoading(false)
      return
    }

    setLoading(true)
    try {
      // Профиль пользователя содержит ссылки на его корзины, поэтому не
      // зависим от того, попала ли корзина в первую страницу общего списка.
      const profile = await api.users.get(user.id)
      const summary = profile.carts[0]

      if (!summary) {
        setCart(null)
      } else {
        setCart(await api.carts.get(summary.idCart))
      }

      setError(null)
    } catch (reason) {
      setError(reason)
    } finally {
      setLoading(false)
    }
  }, [user])

  useEffect(() => {
    void refresh()
  }, [refresh])

  const addProduct = useCallback(
    async (product: ProductSummary, quantity = 1) => {
      if (!user) {
        throw new Error('Войдите, чтобы добавить товар в корзину.')
      }

      if (quantity < 1) {
        throw new Error('Количество должно быть не меньше 1.')
      }

      let current = cart
      if (!current) {
        current = await api.carts.create({ userId: user.id })
      }

      const existing = current.cartItems.find(
        (item) => item.productId === product.idProduct,
      )

      if (existing) {
        await api.cartItems.patch(existing.idCartItem, {
          quantity: existing.quantity + quantity,
        })
      } else {
        await api.cartItems.create({
          cartId: current.idCart,
          productId: product.idProduct,
          quantity,
        })
      }

      await refresh()
    },
    [cart, user, refresh],
  )

  const updateQuantity = useCallback(
    async (cartItemId: number, quantity: number) => {
      if (quantity < 1) {
        throw new Error('Количество должно быть не меньше 1.')
      }

      await api.cartItems.patch(cartItemId, { quantity })
      await refresh()
    },
    [refresh],
  )

  const removeItem = useCallback(
    async (cartItemId: number) => {
      await api.cartItems.remove(cartItemId)
      await refresh()
    },
    [refresh],
  )

  const clear = useCallback(async () => {
    if (!cart) {
      return
    }

    await Promise.all(
      cart.cartItems.map((item) => api.cartItems.remove(item.idCartItem)),
    )
    await refresh()
  }, [cart, refresh])

  const checkout = useCallback(async (): Promise<Order> => {
    if (!user) {
      throw new Error('Войдите, чтобы оформить заказ.')
    }

    if (!cart || cart.cartItems.length === 0) {
      throw new Error('Корзина пуста.')
    }

    const order = await api.orders.create({ userId: user.id })
    const createdItemIds: number[] = []

    try {
      for (const item of cart.cartItems) {
        const price =
          item.product?.price ?? (await api.products.get(item.productId)).price

        const created = await api.orderItems.create({
          orderId: order.idOrder,
          productId: item.productId,
          quantity: item.quantity,
          price,
        })
        createdItemIds.push(created.idCartItem)
      }
    } catch (reason) {
      await Promise.allSettled(
        createdItemIds.map((id) => api.orderItems.remove(id)),
      )
      await api.orders.remove(order.idOrder).catch(() => undefined)
      throw reason
    }

    await Promise.all(
      cart.cartItems.map((item) => api.cartItems.remove(item.idCartItem)),
    )
    await refresh()

    return order
  }, [cart, user, refresh])

  const { itemCount, total } = useMemo(() => {
    if (!cart) {
      return { itemCount: 0, total: 0 }
    }

    return cart.cartItems.reduce(
      (acc, item) => {
        const price = item.product?.price ?? 0
        return {
          itemCount: acc.itemCount + item.quantity,
          total: acc.total + price * item.quantity,
        }
      },
      { itemCount: 0, total: 0 },
    )
  }, [cart])

  const value = useMemo<CartContextValue>(
    () => ({
      cart,
      loading,
      error,
      itemCount,
      total,
      refresh,
      addProduct,
      updateQuantity,
      removeItem,
      clear,
      checkout,
    }),
    [
      cart,
      loading,
      error,
      itemCount,
      total,
      refresh,
      addProduct,
      updateQuantity,
      removeItem,
      clear,
      checkout,
    ],
  )

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}
