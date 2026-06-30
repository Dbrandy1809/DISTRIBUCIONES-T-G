import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import { slugify } from '@/lib/utils'
import { Button, Input, Textarea, Toggle, Modal, Badge, ConfirmDialog, EmptyState, Spinner } from '@/components/shared/UI'
import ImageUpload from '@/components/shared/ImageUpload'
import { Plus, Edit2, Trash2, Tag, GripVertical, ChevronUp, ChevronDown } from 'lucide-react'
import toast from 'react-hot-toast'

const EMPTY = { nombre: '', slug: '', descripcion: '', icono: '📦', orden: 0, activo: true }

export default function AdminCategories() {
  const qc = useQueryClient()
  const [modalOpen, setModalOpen] = useState(false)
  const [editCat, setEditCat] = useState(null)
  const [form, setForm] = useState(EMPTY)
  const [deleteTarget, setDeleteTarget] = useState(null)

  const { data: categories = [], isLoading } = useQuery({
    queryKey: ['cats-admin'],
    queryFn: async () => {
      const { data } = await supabase.from('categorias').select('*').order('orden')
      return data ?? []
    },
  })

  const saveMutation = useMutation({
    mutationFn: async (data) => {
      const payload = {
        nombre: data.nombre.trim(),
        slug: data.slug || slugify(data.nombre),
        descripcion: data.descripcion || null,
        icono: data.icono || '📦',
        orden: Number(data.orden) || 0,
        activo: data.activo,
      }
      if (editCat) {
        const { error } = await supabase.from('categorias').update(payload).eq('id', editCat.id)
        if (error) throw error
      } else {
        const { error } = await supabase.from('categorias').insert(payload)
        if (error) throw error
      }
    },
    onSuccess: () => {
      qc.invalidateQueries(['cats-admin'])
      qc.invalidateQueries(['categorias-pub'])
      toast.success(editCat ? 'Categoría actualizada' : 'Categoría creada')
      setModalOpen(false); setEditCat(null); setForm(EMPTY)
    },
    onError: (e) => toast.error(e.message?.includes('unique') ? 'El slug ya existe' : 'Error al guardar'),
  })

  const deleteMutation = useMutation({
    mutationFn: async (id) => {
      const { error } = await supabase.from('categorias').delete().eq('id', id)
      if (error) throw error
    },
    onSuccess: () => { qc.invalidateQueries(['cats-admin']); qc.invalidateQueries(['categorias-pub']); toast.success('Categoría eliminada'); setDeleteTarget(null) },
    onError: () => toast.error('Error al eliminar'),
  })

  const moveOrder = async (cat, dir) => {
    const sorted = [...categories].sort((a, b) => a.orden - b.orden)
    const idx = sorted.findIndex(c => c.id === cat.id)
    const swapIdx = idx + dir
    if (swapIdx < 0 || swapIdx >= sorted.length) return
    const updates = [
      { id: sorted[idx].id, orden: sorted[swapIdx].orden },
      { id: sorted[swapIdx].id, orden: sorted[idx].orden },
    ]
    await Promise.all(updates.map(u => supabase.from('categorias').update({ orden: u.orden }).eq('id', u.id)))
    qc.invalidateQueries(['cats-admin'])
    qc.invalidateQueries(['categorias-pub'])
  }

  const openEdit = (cat) => {
    setEditCat(cat)
    setForm({ nombre: cat.nombre, slug: cat.slug, descripcion: cat.descripcion ?? '', icono: cat.icono ?? '📦', orden: cat.orden, activo: cat.activo })
    setModalOpen(true)
  }

  const sorted = [...categories].sort((a, b) => a.orden - b.orden)

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="section-title">Categorías</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">{categories.length} categorías</p>
        </div>
        <Button onClick={() => { setEditCat(null); setForm(EMPTY); setModalOpen(true) }}>
          <Plus className="w-4 h-4" />Nueva categoría
        </Button>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-16"><Spinner size="lg" /></div>
      ) : sorted.length === 0 ? (
        <EmptyState icon={Tag} title="Sin categorías" description="Crea la primera categoría" />
      ) : (
        <div className="card overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100 dark:border-gray-800 bg-gray-50 dark:bg-gray-800/50">
                <th className="text-left px-4 py-3 font-semibold text-gray-600 dark:text-gray-400">Orden</th>
                <th className="text-left px-4 py-3 font-semibold text-gray-600 dark:text-gray-400">Categoría</th>
                <th className="text-left px-4 py-3 font-semibold text-gray-600 dark:text-gray-400 hidden sm:table-cell">Slug</th>
                <th className="text-center px-4 py-3 font-semibold text-gray-600 dark:text-gray-400">Estado</th>
                <th className="text-center px-4 py-3 font-semibold text-gray-600 dark:text-gray-400">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {sorted.map((cat, i) => (
                <tr key={cat.id} className="border-b border-gray-50 dark:border-gray-800/50 hover:bg-gray-50 dark:hover:bg-gray-800/30 transition-colors">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1">
                      <button onClick={() => moveOrder(cat, -1)} disabled={i === 0} className="p-1 rounded hover:bg-gray-200 dark:hover:bg-gray-700 disabled:opacity-30 transition-colors">
                        <ChevronUp className="w-3.5 h-3.5" />
                      </button>
                      <span className="text-gray-400 w-6 text-center text-xs">{cat.orden}</span>
                      <button onClick={() => moveOrder(cat, 1)} disabled={i === sorted.length - 1} className="p-1 rounded hover:bg-gray-200 dark:hover:bg-gray-700 disabled:opacity-30 transition-colors">
                        <ChevronDown className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <span className="text-xl">{cat.icono}</span>
                      <span className="font-medium text-gray-900 dark:text-white">{cat.nombre}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-gray-400 hidden sm:table-cell font-mono text-xs">{cat.slug}</td>
                  <td className="px-4 py-3 text-center">
                    <Badge color={cat.activo ? 'green' : 'red'}>{cat.activo ? 'Activa' : 'Inactiva'}</Badge>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-center gap-2">
                      <button onClick={() => openEdit(cat)} className="p-1.5 rounded-lg text-gray-400 hover:text-brand-500 hover:bg-brand-50 dark:hover:bg-brand-900/20 transition-colors">
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button onClick={() => setDeleteTarget(cat)} className="p-1.5 rounded-lg text-gray-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={modalOpen} onClose={() => { setModalOpen(false); setEditCat(null) }} title={editCat ? 'Editar categoría' : 'Nueva categoría'} size="md">
        <form onSubmit={(e) => { e.preventDefault(); saveMutation.mutate(form) }} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <Input label="Nombre *" value={form.nombre} onChange={e => setForm({ ...form, nombre: e.target.value, slug: slugify(e.target.value) })} required className="col-span-2" />
            <Input label="Slug" value={form.slug} onChange={e => setForm({ ...form, slug: e.target.value })} placeholder="auto-generado" />
            <Input label="Ícono (emoji)" value={form.icono} onChange={e => setForm({ ...form, icono: e.target.value })} placeholder="📦" />
            <Input label="Orden" type="number" value={form.orden} onChange={e => setForm({ ...form, orden: e.target.value })} className="col-span-2" />
          </div>
          <Textarea label="Descripción" value={form.descripcion} onChange={e => setForm({ ...form, descripcion: e.target.value })} rows={2} />
          <Toggle checked={form.activo} onChange={v => setForm({ ...form, activo: v })} label="Categoría activa" />
          <div className="flex gap-3 pt-4 border-t border-gray-100 dark:border-gray-800">
            <Button type="button" variant="secondary" onClick={() => { setModalOpen(false); setEditCat(null) }} className="flex-1">Cancelar</Button>
            <Button type="submit" className="flex-1" loading={saveMutation.isPending}>Guardar</Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteMutation.mutate(deleteTarget.id)}
        loading={deleteMutation.isPending}
        title="Eliminar categoría"
        description={`¿Eliminar "${deleteTarget?.nombre}"? Los productos de esta categoría quedarán sin categoría.`}
      />
    </div>
  )
}
