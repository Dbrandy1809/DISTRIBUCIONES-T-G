import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import { formatPrice, slugify } from '@/lib/utils'
import { Button, Input, Textarea, Select, Toggle, Modal, Badge, ConfirmDialog, EmptyState, Spinner } from '@/components/shared/UI'
import ImageUpload from '@/components/shared/ImageUpload'
import { Plus, Search, Edit2, Trash2, Package, X, Filter } from 'lucide-react'
import toast from 'react-hot-toast'
import { cn } from '@/lib/utils'

const EMPTY_FORM = {
  nombre: '', codigo: '', categoria_id: '', subcategoria: '',
  precio: '', precio_promo: '', imagen_url: '', marca: '',
  descripcion: '', stock: 0, unidad: 'unidad', activo: true, destacado: false,
}

function ProductForm({ form, setForm, categories, onSubmit, loading, onClose }) {
  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <Input label="Nombre *" value={form.nombre} onChange={e => setForm({ ...form, nombre: e.target.value })} required className="col-span-2" />
        <Input label="Código *" value={form.codigo} onChange={e => setForm({ ...form, codigo: e.target.value })} required placeholder="Ej: 1234" />
        <Input label="Marca" value={form.marca} onChange={e => setForm({ ...form, marca: e.target.value })} />
        <Select label="Categoría" value={form.categoria_id} onChange={e => setForm({ ...form, categoria_id: e.target.value })}>
          <option value="">Sin categoría</option>
          {categories.map(c => <option key={c.id} value={c.id}>{c.icono} {c.nombre}</option>)}
        </Select>
        <Input label="Subcategoría" value={form.subcategoria} onChange={e => setForm({ ...form, subcategoria: e.target.value })} />
        <Input label="Precio *" type="number" value={form.precio} onChange={e => setForm({ ...form, precio: e.target.value })} required min="0" />
        <Input label="Precio promo" type="number" value={form.precio_promo} onChange={e => setForm({ ...form, precio_promo: e.target.value })} min="0" />
        <Input label="Stock" type="number" value={form.stock} onChange={e => setForm({ ...form, stock: Number(e.target.value) })} min="0" />
        <Select label="Unidad" value={form.unidad} onChange={e => setForm({ ...form, unidad: e.target.value })}>
          {['unidad', 'caja', 'paquete', 'docena', 'bulto', 'kg', 'g'].map(u => <option key={u} value={u}>{u}</option>)}
        </Select>
      </div>

      <Textarea label="Descripción" value={form.descripcion} onChange={e => setForm({ ...form, descripcion: e.target.value })} rows={3} />

      <ImageUpload label="Imagen principal" value={form.imagen_url} onChange={url => setForm({ ...form, imagen_url: url })} bucket="productos" />

      <div className="flex items-center gap-6 pt-2">
        <Toggle checked={form.activo} onChange={v => setForm({ ...form, activo: v })} label="Activo" />
        <Toggle checked={form.destacado} onChange={v => setForm({ ...form, destacado: v })} label="Destacado ⭐" />
      </div>

      <div className="flex gap-3 pt-4 border-t border-gray-100 dark:border-gray-800">
        <Button type="button" variant="secondary" onClick={onClose} className="flex-1">Cancelar</Button>
        <Button type="submit" className="flex-1" loading={loading}>Guardar producto</Button>
      </div>
    </form>
  )
}

export default function AdminProducts() {
  const qc = useQueryClient()
  const [search, setSearch] = useState('')
  const [filterActive, setFilterActive] = useState('all')
  const [filterCat, setFilterCat] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [editProduct, setEditProduct] = useState(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [deleteTarget, setDeleteTarget] = useState(null)

  const { data: categories = [] } = useQuery({
    queryKey: ['cats-admin'],
    queryFn: async () => {
      const { data } = await supabase.from('categorias').select('*').order('orden')
      return data ?? []
    },
  })

  const { data: products = [], isLoading } = useQuery({
    queryKey: ['products-admin', search, filterActive, filterCat],
    queryFn: async () => {
      let q = supabase.from('productos').select('*, categorias(nombre,icono)').order('nombre')
      if (search) q = q.or(`nombre.ilike.%${search}%,codigo.ilike.%${search}%,marca.ilike.%${search}%`)
      if (filterActive === 'active') q = q.eq('activo', true)
      if (filterActive === 'inactive') q = q.eq('activo', false)
      if (filterCat) q = q.eq('categoria_id', filterCat)
      const { data, error } = await q.limit(1000)
      if (error) throw error
      return data ?? []
    },
  })

  const saveMutation = useMutation({
    mutationFn: async (data) => {
      const payload = {
        nombre: data.nombre.trim(),
        codigo: data.codigo.trim(),
        categoria_id: data.categoria_id || null,
        subcategoria: data.subcategoria || null,
        precio: Number(data.precio),
        precio_promo: data.precio_promo ? Number(data.precio_promo) : null,
        imagen_url: data.imagen_url || null,
        marca: data.marca || null,
        descripcion: data.descripcion || null,
        stock: Number(data.stock),
        unidad: data.unidad,
        activo: data.activo,
        destacado: data.destacado,
      }
      if (editProduct) {
        const { error } = await supabase.from('productos').update(payload).eq('id', editProduct.id)
        if (error) throw error
      } else {
        const { error } = await supabase.from('productos').insert(payload)
        if (error) throw error
      }
    },
    onSuccess: () => {
      qc.invalidateQueries(['products-admin'])
      qc.invalidateQueries(['productos-pub'])
      toast.success(editProduct ? 'Producto actualizado' : 'Producto creado')
      setModalOpen(false)
      setEditProduct(null)
      setForm(EMPTY_FORM)
    },
    onError: (err) => toast.error(err.message?.includes('unique') ? 'El código ya existe' : 'Error al guardar'),
  })

  const deleteMutation = useMutation({
    mutationFn: async (id) => {
      const { error } = await supabase.from('productos').delete().eq('id', id)
      if (error) throw error
    },
    onSuccess: () => {
      qc.invalidateQueries(['products-admin'])
      qc.invalidateQueries(['productos-pub'])
      toast.success('Producto eliminado')
      setDeleteTarget(null)
    },
    onError: () => toast.error('Error al eliminar'),
  })

  const toggleActive = async (product) => {
    const { error } = await supabase.from('productos').update({ activo: !product.activo }).eq('id', product.id)
    if (!error) {
      qc.invalidateQueries(['products-admin'])
      qc.invalidateQueries(['productos-pub'])
      toast.success(product.activo ? 'Desactivado' : 'Activado')
    }
  }

  const openEdit = (product) => {
    setEditProduct(product)
    setForm({
      nombre: product.nombre,
      codigo: product.codigo,
      categoria_id: product.categoria_id ?? '',
      subcategoria: product.subcategoria ?? '',
      precio: product.precio,
      precio_promo: product.precio_promo ?? '',
      imagen_url: product.imagen_url ?? '',
      marca: product.marca ?? '',
      descripcion: product.descripcion ?? '',
      stock: product.stock ?? 0,
      unidad: product.unidad ?? 'unidad',
      activo: product.activo,
      destacado: product.destacado ?? false,
    })
    setModalOpen(true)
  }

  const openNew = () => {
    setEditProduct(null)
    setForm(EMPTY_FORM)
    setModalOpen(true)
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="section-title">Productos</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">{products.length} resultados</p>
        </div>
        <Button onClick={openNew}>
          <Plus className="w-4 h-4" />
          Nuevo producto
        </Button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            placeholder="Buscar nombre, código, marca..."
            className="input pl-9"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
          {search && <button onClick={() => setSearch('')} className="absolute right-3 top-1/2 -translate-y-1/2"><X className="w-4 h-4 text-gray-400" /></button>}
        </div>
        <select className="input w-auto min-w-[140px]" value={filterActive} onChange={e => setFilterActive(e.target.value)}>
          <option value="all">Todos</option>
          <option value="active">Activos</option>
          <option value="inactive">Inactivos</option>
        </select>
        <select className="input w-auto min-w-[160px]" value={filterCat} onChange={e => setFilterCat(e.target.value)}>
          <option value="">Todas las categorías</option>
          {categories.map(c => <option key={c.id} value={c.id}>{c.nombre}</option>)}
        </select>
      </div>

      {/* Table */}
      {isLoading ? (
        <div className="flex justify-center py-16"><Spinner size="lg" /></div>
      ) : products.length === 0 ? (
        <EmptyState icon={Package} title="Sin productos" description="Agrega el primer producto" action={<Button onClick={openNew}><Plus className="w-4 h-4" />Nuevo producto</Button>} />
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100 dark:border-gray-800 bg-gray-50 dark:bg-gray-800/50">
                  <th className="text-left px-4 py-3 font-semibold text-gray-600 dark:text-gray-400">Producto</th>
                  <th className="text-left px-4 py-3 font-semibold text-gray-600 dark:text-gray-400 hidden md:table-cell">Código</th>
                  <th className="text-left px-4 py-3 font-semibold text-gray-600 dark:text-gray-400 hidden lg:table-cell">Categoría</th>
                  <th className="text-right px-4 py-3 font-semibold text-gray-600 dark:text-gray-400">Precio</th>
                  <th className="text-center px-4 py-3 font-semibold text-gray-600 dark:text-gray-400">Estado</th>
                  <th className="text-center px-4 py-3 font-semibold text-gray-600 dark:text-gray-400">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {products.map((p, i) => (
                  <tr key={p.id} className={cn('border-b border-gray-50 dark:border-gray-800/50 hover:bg-gray-50 dark:hover:bg-gray-800/30 transition-colors', i % 2 === 0 ? '' : 'bg-gray-50/30 dark:bg-gray-800/10')}>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg bg-gray-100 dark:bg-gray-800 flex-shrink-0 overflow-hidden">
                          {p.imagen_url
                            ? <img src={p.imagen_url} alt={p.nombre} className="w-full h-full object-cover" />
                            : <Package className="w-5 h-5 text-gray-400 m-auto mt-2.5" />
                          }
                        </div>
                        <div>
                          <p className="font-medium text-gray-900 dark:text-white line-clamp-1">{p.nombre.trim()}</p>
                          {p.marca && <p className="text-xs text-gray-400">{p.marca}</p>}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-gray-500 dark:text-gray-400 hidden md:table-cell">{p.codigo}</td>
                    <td className="px-4 py-3 hidden lg:table-cell">
                      {p.categorias ? <span className="text-gray-600 dark:text-gray-300">{p.categorias.icono} {p.categorias.nombre}</span> : <span className="text-gray-300">—</span>}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <p className="font-bold text-brand-600 dark:text-brand-400">{formatPrice(p.precio_promo ?? p.precio)}</p>
                      {p.precio_promo && <p className="text-xs text-gray-400 line-through">{formatPrice(p.precio)}</p>}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <button onClick={() => toggleActive(p)}>
                        <Badge color={p.activo ? 'green' : 'red'}>{p.activo ? 'Activo' : 'Inactivo'}</Badge>
                      </button>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-center gap-2">
                        <button onClick={() => openEdit(p)} className="p-1.5 rounded-lg text-gray-400 hover:text-brand-500 hover:bg-brand-50 dark:hover:bg-brand-900/20 transition-colors">
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button onClick={() => setDeleteTarget(p)} className="p-1.5 rounded-lg text-gray-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Product Modal */}
      <Modal
        open={modalOpen}
        onClose={() => { setModalOpen(false); setEditProduct(null); setForm(EMPTY_FORM) }}
        title={editProduct ? 'Editar producto' : 'Nuevo producto'}
        size="xl"
      >
        <ProductForm
          form={form}
          setForm={setForm}
          categories={categories}
          onSubmit={(e) => { e.preventDefault(); saveMutation.mutate(form) }}
          loading={saveMutation.isPending}
          onClose={() => { setModalOpen(false); setEditProduct(null); setForm(EMPTY_FORM) }}
        />
      </Modal>

      {/* Delete confirm */}
      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteMutation.mutate(deleteTarget.id)}
        loading={deleteMutation.isPending}
        title="Eliminar producto"
        description={`¿Eliminar "${deleteTarget?.nombre.trim()}"? Esta acción no se puede deshacer.`}
      />
    </div>
  )
}
