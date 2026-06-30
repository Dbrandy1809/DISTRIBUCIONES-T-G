import { useState, useCallback } from 'react'
import { useQuery } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import { debounce, formatPrice, whatsappLink, generateOrderMessage } from '@/lib/utils'
import { useCartStore } from '@/store/cartStore'
import { useAuthStore } from '@/store/authStore'
import DarkModeToggle from '@/components/shared/DarkModeToggle'
import { Spinner, Badge, Modal, Button } from '@/components/shared/UI'
import { Search, ShoppingCart, X, Plus, Minus, Trash2, Send, ChevronRight, ShoppingBag, Settings, Package, Tag } from 'lucide-react'
import { Link } from 'react-router-dom'
import toast from 'react-hot-toast'
import { cn } from '@/lib/utils'

// ─── Hooks ───────────────────────────────────────────────────────────────────
function useConfig() {
  return useQuery({
    queryKey: ['config'],
    queryFn: async () => {
      const { data } = await supabase.from('configuraciones').select('clave,valor')
      return Object.fromEntries((data ?? []).map(r => [r.clave, r.valor]))
    },
    staleTime: 1000 * 60 * 10,
  })
}

function useCategories() {
  return useQuery({
    queryKey: ['categorias-pub'],
    queryFn: async () => {
      const { data } = await supabase.from('categorias').select('*').eq('activo', true).order('orden')
      return data ?? []
    },
  })
}

function useProducts(search, categoryId) {
  return useQuery({
    queryKey: ['productos-pub', search, categoryId],
    queryFn: async () => {
      let q = supabase
        .from('productos')
        .select('*, categorias(nombre,slug,icono)')
        .eq('activo', true)
        .order('nombre')

      if (categoryId) q = q.eq('categoria_id', categoryId)
      if (search) {
        q = q.or(`nombre.ilike.%${search}%,codigo.ilike.%${search}%,marca.ilike.%${search}%`)
      }

      const { data, error } = await q.limit(1000)
      if (error) throw error
      return data ?? []
    },
  })
}

// ─── Product Card ─────────────────────────────────────────────────────────────
function ProductCard({ product, onAdd, onView }) {
  const hasPromo = product.precio_promo && product.precio_promo < product.precio
  const discount = hasPromo ? Math.round(((product.precio - product.precio_promo) / product.precio) * 100) : 0
  const finalPrice = hasPromo ? product.precio_promo : product.precio

  return (
    <div className="product-card group animate-fade-in">
      {/* Image */}
      <div
        className="relative aspect-square bg-gradient-to-br from-gray-100 to-gray-200 dark:from-gray-800 dark:to-gray-700 overflow-hidden cursor-pointer"
        onClick={() => onView(product)}
      >
        {product.imagen_url ? (
          <img
            src={product.imagen_url}
            alt={product.nombre}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
            loading="lazy"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <Package className="w-12 h-12 text-gray-300 dark:text-gray-600" />
          </div>
        )}
        {hasPromo && (
          <span className="absolute top-2 left-2 bg-red-500 text-white text-xs font-bold px-2 py-1 rounded-lg">
            -{discount}%
          </span>
        )}
        {product.destacado && (
          <span className="absolute top-2 right-2 bg-brand-500 text-white text-xs font-bold px-2 py-1 rounded-lg">
            ⭐ Top
          </span>
        )}
      </div>

      {/* Info */}
      <div className="p-3">
        <p className="text-xs text-gray-400 dark:text-gray-500 mb-0.5">#{product.codigo}</p>
        <h3
          className="text-sm font-semibold text-gray-900 dark:text-white leading-tight cursor-pointer hover:text-brand-600 dark:hover:text-brand-400 transition-colors line-clamp-2"
          onClick={() => onView(product)}
        >
          {product.nombre.trim()}
        </h3>
        {product.marca && (
          <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5 truncate">{product.marca}</p>
        )}

        <div className="flex items-center justify-between mt-3">
          <div>
            <p className="text-base font-bold text-brand-600 dark:text-brand-400">{formatPrice(finalPrice)}</p>
            {hasPromo && (
              <p className="text-xs text-gray-400 line-through">{formatPrice(product.precio)}</p>
            )}
          </div>
          <button
            onClick={() => onAdd(product)}
            className="w-9 h-9 bg-brand-500 hover:bg-brand-600 text-white rounded-xl flex items-center justify-center transition-all duration-200 active:scale-90 shadow-sm hover:shadow-md"
          >
            <Plus className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  )
}

// ─── Cart Drawer ──────────────────────────────────────────────────────────────
function CartDrawer({ open, onClose, config }) {
  const { items, updateQuantity, removeItem, clearCart } = useCartStore()
  const total = items.reduce((s, i) => s + (i.product.precio_promo ?? i.product.precio) * i.quantity, 0)

  const handleSend = () => {
    if (!items.length) return
    const msg = generateOrderMessage(items, {
      intro: config?.whatsapp_mensaje,
      footer: config?.whatsapp_footer,
    })
    const phone = config?.empresa_whatsapp ?? ''
    window.open(whatsappLink(phone, msg), '_blank')
    toast.success('¡Pedido enviado a WhatsApp!')
  }

  return (
    <>
      {open && <div className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm" onClick={onClose} />}
      <div className={cn(
        'fixed right-0 top-0 h-full w-full max-w-sm z-50 flex flex-col transition-transform duration-300 ease-out',
        'bg-white dark:bg-gray-900 shadow-2xl',
        open ? 'translate-x-0' : 'translate-x-full'
      )}>
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-gray-100 dark:border-gray-800">
          <div className="flex items-center gap-2">
            <ShoppingCart className="w-5 h-5 text-brand-500" />
            <h2 className="font-bold text-gray-900 dark:text-white">Mi pedido</h2>
            <Badge color="orange">{items.length}</Badge>
          </div>
          <div className="flex items-center gap-2">
            {items.length > 0 && (
              <button onClick={clearCart} className="text-xs text-red-400 hover:text-red-500">Vaciar</button>
            )}
            <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Items */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {items.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center py-16">
              <ShoppingBag className="w-16 h-16 text-gray-200 dark:text-gray-700 mb-4" />
              <p className="text-gray-500 dark:text-gray-400 font-medium">Tu pedido está vacío</p>
              <p className="text-sm text-gray-400 dark:text-gray-500 mt-1">Agrega productos del catálogo</p>
            </div>
          ) : (
            items.map(({ product, quantity }) => (
              <div key={product.id} className="flex items-center gap-3 p-3 rounded-xl bg-gray-50 dark:bg-gray-800">
                <div className="w-12 h-12 rounded-lg bg-gray-200 dark:bg-gray-700 flex-shrink-0 overflow-hidden">
                  {product.imagen_url
                    ? <img src={product.imagen_url} alt={product.nombre} className="w-full h-full object-cover" />
                    : <Package className="w-6 h-6 text-gray-400 m-auto mt-3" />
                  }
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900 dark:text-white truncate">{product.nombre.trim()}</p>
                  <p className="text-sm text-brand-600 dark:text-brand-400 font-bold">
                    {formatPrice((product.precio_promo ?? product.precio) * quantity)}
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  <button onClick={() => updateQuantity(product.id, quantity - 1)} className="w-7 h-7 rounded-lg bg-gray-200 dark:bg-gray-700 flex items-center justify-center hover:bg-brand-100 dark:hover:bg-brand-900/30 transition-colors">
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="w-6 text-center text-sm font-bold">{quantity}</span>
                  <button onClick={() => updateQuantity(product.id, quantity + 1)} className="w-7 h-7 rounded-lg bg-gray-200 dark:bg-gray-700 flex items-center justify-center hover:bg-brand-100 dark:hover:bg-brand-900/30 transition-colors">
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                  <button onClick={() => removeItem(product.id)} className="w-7 h-7 rounded-lg text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 flex items-center justify-center transition-colors ml-1">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        {items.length > 0 && (
          <div className="p-5 border-t border-gray-100 dark:border-gray-800 space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-gray-600 dark:text-gray-400 font-medium">Total</span>
              <span className="text-xl font-bold text-gray-900 dark:text-white">{formatPrice(total)}</span>
            </div>
            <button
              onClick={handleSend}
              className="w-full flex items-center justify-center gap-2 py-3.5 bg-green-500 hover:bg-green-600 text-white font-bold rounded-xl transition-all duration-200 active:scale-95 shadow-md"
            >
              <Send className="w-5 h-5" />
              Enviar pedido por WhatsApp
            </button>
          </div>
        )}
      </div>
    </>
  )
}

// ─── Product Detail Modal ─────────────────────────────────────────────────────
function ProductModal({ product, onClose, onAdd }) {
  const hasPromo = product?.precio_promo && product.precio_promo < product.precio
  const discount = hasPromo ? Math.round(((product.precio - product.precio_promo) / product.precio) * 100) : 0
  const finalPrice = hasPromo ? product?.precio_promo : product?.precio
  const [qty, setQty] = useState(1)

  if (!product) return null

  return (
    <Modal open={!!product} onClose={onClose} title="" size="lg">
      <div className="flex flex-col md:flex-row gap-6 -mt-4">
        {/* Image */}
        <div className="w-full md:w-64 flex-shrink-0">
          <div className="aspect-square rounded-2xl bg-gray-100 dark:bg-gray-800 overflow-hidden">
            {product.imagen_url
              ? <img src={product.imagen_url} alt={product.nombre} className="w-full h-full object-cover" />
              : <div className="w-full h-full flex items-center justify-center"><Package className="w-20 h-20 text-gray-300" /></div>
            }
          </div>
        </div>

        {/* Info */}
        <div className="flex-1 space-y-4">
          <div>
            <p className="text-sm text-gray-400">Código: #{product.codigo}</p>
            <h2 className="text-xl font-bold text-gray-900 dark:text-white mt-1">{product.nombre.trim()}</h2>
            {product.marca && <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">{product.marca}</p>}
          </div>

          {product.descripcion && (
            <p className="text-sm text-gray-600 dark:text-gray-400 leading-relaxed">{product.descripcion}</p>
          )}

          <div className="flex items-end gap-3">
            <div>
              <p className="text-2xl font-bold text-brand-600 dark:text-brand-400">{formatPrice(finalPrice)}</p>
              {hasPromo && (
                <p className="text-sm text-gray-400 line-through">{formatPrice(product.precio)}</p>
              )}
            </div>
            {hasPromo && <Badge color="red">-{discount}% OFF</Badge>}
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 border border-gray-200 dark:border-gray-700 rounded-xl overflow-hidden">
              <button onClick={() => setQty(q => Math.max(1, q - 1))} className="px-3 py-2 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">
                <Minus className="w-4 h-4" />
              </button>
              <span className="px-3 font-bold text-gray-900 dark:text-white">{qty}</span>
              <button onClick={() => setQty(q => q + 1)} className="px-3 py-2 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">
                <Plus className="w-4 h-4" />
              </button>
            </div>
            <Button
              onClick={() => { onAdd(product, qty); onClose() }}
              className="flex-1"
              size="lg"
            >
              <ShoppingCart className="w-4 h-4" />
              Agregar al pedido
            </Button>
          </div>

          {product.categorias && (
            <div className="flex items-center gap-2">
              <Tag className="w-4 h-4 text-gray-400" />
              <span className="text-sm text-gray-500 dark:text-gray-400">
                {product.categorias.icono} {product.categorias.nombre}
              </span>
            </div>
          )}
        </div>
      </div>
    </Modal>
  )
}

// ─── Main Catalog Page ────────────────────────────────────────────────────────
export default function CatalogPage() {
  const [search, setSearch] = useState('')
  const [searchInput, setSearchInput] = useState('')
  const [activeCategory, setActiveCategory] = useState(null)
  const [cartOpen, setCartOpen] = useState(false)
  const [selectedProduct, setSelectedProduct] = useState(null)

  const { data: config = {} } = useConfig()
  const { data: categories = [] } = useCategories()
  const { data: products = [], isLoading } = useProducts(search, activeCategory)
  const { addItem, items } = useCartStore()
  const { isAdmin } = useAuthStore()

  const totalItems = items.reduce((s, i) => s + i.quantity, 0)

  const debouncedSearch = useCallback(debounce(setSearch, 350), [])

  const handleSearchChange = (e) => {
    setSearchInput(e.target.value)
    debouncedSearch(e.target.value)
  }

  const handleAdd = (product, qty = 1) => {
    addItem(product, qty)
    toast.success(`${product.nombre.trim().slice(0, 30)}... agregado`, { icon: '🛒' })
    setCartOpen(true)
  }

  const empresa = config?.empresa_nombre ?? 'Distribuciones T&G'
  const primaryColor = config?.color_primario ?? '#f97316'

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
      {/* ── Navbar ── */}
      <header className="sticky top-0 z-30 glass border-b border-gray-200/50 dark:border-gray-800/50 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center gap-4">
          {/* Logo/Brand */}
          <div className="flex items-center gap-2.5 flex-shrink-0">
            {config?.empresa_logo ? (
              <img src={config.empresa_logo} alt={empresa} className="h-9 w-auto object-contain" />
            ) : (
              <div className="w-9 h-9 bg-brand-gradient rounded-xl flex items-center justify-center shadow-sm">
                <ShoppingBag className="w-5 h-5 text-white" />
              </div>
            )}
            <span className="font-display text-lg font-bold text-gray-900 dark:text-white hidden sm:block">
              {empresa}
            </span>
          </div>

          {/* Search */}
          <div className="flex-1 max-w-xl relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              placeholder="Buscar por nombre, código, marca..."
              className="input pl-10 h-10"
              value={searchInput}
              onChange={handleSearchChange}
            />
            {searchInput && (
              <button
                onClick={() => { setSearchInput(''); setSearch('') }}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Actions */}
          <div className="flex items-center gap-2">
            <DarkModeToggle />
            {isAdmin && (
              <Link to="/admin" className="p-2.5 rounded-xl bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors" title="Panel admin">
                <Settings className="w-5 h-5 text-gray-600 dark:text-gray-300" />
              </Link>
            )}
            <button
              onClick={() => setCartOpen(true)}
              className="relative p-2.5 bg-brand-500 hover:bg-brand-600 text-white rounded-xl transition-all duration-200 active:scale-95 shadow-sm"
            >
              <ShoppingCart className="w-5 h-5" />
              {totalItems > 0 && (
                <span className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-red-500 text-white text-xs font-bold rounded-full flex items-center justify-center animate-fade-in">
                  {totalItems > 9 ? '9+' : totalItems}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* ── Category filter ── */}
        <div className="max-w-7xl mx-auto px-4 pb-3">
          <div className="flex items-center gap-2 overflow-x-auto pb-1 hide-scrollbar">
            <button
              onClick={() => setActiveCategory(null)}
              className={cn(
                'flex-shrink-0 px-4 py-1.5 rounded-full text-sm font-medium transition-all duration-200',
                !activeCategory
                  ? 'bg-brand-500 text-white shadow-sm'
                  : 'bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-300 border border-gray-200 dark:border-gray-700 hover:border-brand-300'
              )}
            >
              Todos
            </button>
            {categories.map(cat => (
              <button
                key={cat.id}
                onClick={() => setActiveCategory(activeCategory === cat.id ? null : cat.id)}
                className={cn(
                  'flex-shrink-0 flex items-center gap-1.5 px-4 py-1.5 rounded-full text-sm font-medium transition-all duration-200',
                  activeCategory === cat.id
                    ? 'bg-brand-500 text-white shadow-sm'
                    : 'bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-300 border border-gray-200 dark:border-gray-700 hover:border-brand-300'
                )}
              >
                <span>{cat.icono}</span>
                {cat.nombre}
              </button>
            ))}
          </div>
        </div>
      </header>

      {/* ── Main content ── */}
      <main className="max-w-7xl mx-auto px-4 py-6">
        {/* Results header */}
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="section-title">
              {activeCategory
                ? categories.find(c => c.id === activeCategory)?.nombre ?? 'Categoría'
                : search ? `Resultados para "${search}"` : 'Catálogo completo'
              }
            </h2>
            {!isLoading && (
              <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">
                {products.length} {products.length === 1 ? 'producto' : 'productos'}
              </p>
            )}
          </div>
        </div>

        {/* Grid */}
        {isLoading ? (
          <div className="flex items-center justify-center py-24">
            <Spinner size="lg" />
          </div>
        ) : products.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-24 text-center">
            <Package className="w-16 h-16 text-gray-200 dark:text-gray-700 mb-4" />
            <h3 className="font-semibold text-gray-700 dark:text-gray-300">Sin productos</h3>
            <p className="text-sm text-gray-400 dark:text-gray-500 mt-1">Intenta con otra búsqueda o categoría</p>
            <button onClick={() => { setSearchInput(''); setSearch(''); setActiveCategory(null) }} className="mt-4 text-brand-500 text-sm hover:underline">
              Ver todos los productos
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3">
            {products.map(product => (
              <ProductCard
                key={product.id}
                product={product}
                onAdd={handleAdd}
                onView={setSelectedProduct}
              />
            ))}
          </div>
        )}
      </main>

      {/* ── Footer ── */}
      <footer className="border-t border-gray-200 dark:border-gray-800 mt-12 py-8 px-4">
        <div className="max-w-7xl mx-auto text-center text-sm text-gray-400 dark:text-gray-500">
          <p className="font-medium text-gray-600 dark:text-gray-300">{empresa}</p>
          {config?.empresa_direccion && <p className="mt-1">{config.empresa_direccion}</p>}
          {config?.empresa_horario && <p>{config.empresa_horario}</p>}
          <p className="mt-3">© {new Date().getFullYear()} Todos los derechos reservados</p>
        </div>
      </footer>

      {/* ── Cart Drawer ── */}
      <CartDrawer open={cartOpen} onClose={() => setCartOpen(false)} config={config} />

      {/* ── Product Modal ── */}
      <ProductModal
        product={selectedProduct}
        onClose={() => setSelectedProduct(null)}
        onAdd={handleAdd}
      />
    </div>
  )
}
