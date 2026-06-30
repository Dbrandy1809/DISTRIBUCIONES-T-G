import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export const useCartStore = create(
  persist(
    (set, get) => ({
      items: [], // [{ product, quantity }]

      addItem: (product, quantity = 1) => {
        const items = get().items
        const existing = items.findIndex(i => i.product.id === product.id)
        if (existing >= 0) {
          const updated = [...items]
          updated[existing] = { ...updated[existing], quantity: updated[existing].quantity + quantity }
          set({ items: updated })
        } else {
          set({ items: [...items, { product, quantity }] })
        }
      },

      removeItem: (productId) => {
        set({ items: get().items.filter(i => i.product.id !== productId) })
      },

      updateQuantity: (productId, quantity) => {
        if (quantity <= 0) {
          get().removeItem(productId)
          return
        }
        set({
          items: get().items.map(i =>
            i.product.id === productId ? { ...i, quantity } : i
          ),
        })
      },

      clearCart: () => set({ items: [] }),

      get totalItems() {
        return get().items.reduce((sum, i) => sum + i.quantity, 0)
      },

      get totalPrice() {
        return get().items.reduce((sum, i) => {
          const precio = i.product.precio_promo ?? i.product.precio
          return sum + precio * i.quantity
        }, 0)
      },
    }),
    {
      name: 'tg-cart',
      partialize: (state) => ({ items: state.items }),
    }
  )
)
