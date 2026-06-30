import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import { Button, Input, Toggle, Modal, Badge, ConfirmDialog, EmptyState, Spinner } from '@/components/shared/UI'
import ImageUpload from '@/components/shared/ImageUpload'
import { Plus, Edit2, Trash2, Image, ChevronUp, ChevronDown } from 'lucide-react'
import toast from 'react-hot-toast'

const EMPTY = { titulo: '', subtitulo: '', imagen_url: '', link: '', color_fondo: '#f97316', color_texto: '#ffffff', orden: 0, activo: true }

export default function AdminBanners() {
  const qc = useQueryClient()
  const [modalOpen, setModalOpen] = useState(false)
  const [editBanner, setEditBanner] = useState(null)
  const [form, setForm] = useState(EMPTY)
  const [deleteTarget, setDeleteTarget] = useState(null)

  const { data: banners = [], isLoading } = useQuery({
    queryKey: ['banners-admin'],
    queryFn: async () => {
      const { data } = await supabase.from('banners').select('*').order('orden')
      return data ?? []
    },
  })

  const saveMutation = useMutation({
    mutationFn: async (data) => {
      const payload = { ...data, titulo: data.titulo || null, subtitulo: data.subtitulo || null, link: data.link || null }
      if (editBanner) {
        const { error } = await supabase.from('banners').update(payload).eq('id', editBanner.id)
        if (error) throw error
      } else {
        const { error } = await supabase.from('banners').insert(payload)
        if (error) throw error
      }
    },
    onSuccess: () => {
      qc.invalidateQueries(['banners-admin'])
      toast.success(editBanner ? 'Banner actualizado' : 'Banner creado')
      setModalOpen(false); setEditBanner(null); setForm(EMPTY)
    },
    onError: () => toast.error('Error al guardar'),
  })

  const deleteMutation = useMutation({
    mutationFn: async (id) => {
      const { error } = await supabase.from('banners').delete().eq('id', id)
      if (error) throw error
    },
    onSuccess: () => { qc.invalidateQueries(['banners-admin']); toast.success('Banner eliminado'); setDeleteTarget(null) },
  })

  const toggleActive = async (banner) => {
    await supabase.from('banners').update({ activo: !banner.activo }).eq('id', banner.id)
    qc.invalidateQueries(['banners-admin'])
    toast.success(banner.activo ? 'Desactivado' : 'Activado')
  }

  const openEdit = (b) => {
    setEditBanner(b)
    setForm({ titulo: b.titulo ?? '', subtitulo: b.subtitulo ?? '', imagen_url: b.imagen_url, link: b.link ?? '', color_fondo: b.color_fondo, color_texto: b.color_texto, orden: b.orden, activo: b.activo })
    setModalOpen(true)
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="section-title">Banners</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">{banners.length} banners</p>
        </div>
        <Button onClick={() => { setEditBanner(null); setForm(EMPTY); setModalOpen(true) }}>
          <Plus className="w-4 h-4" />Nuevo banner
        </Button>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-16"><Spinner size="lg" /></div>
      ) : banners.length === 0 ? (
        <EmptyState icon={Image} title="Sin banners" description="Crea el primer banner para el catálogo" />
      ) : (
        <div className="grid gap-4">
          {banners.map(banner => (
            <div key={banner.id} className="card p-4">
              <div className="flex gap-4 items-start">
                <div className="w-32 h-20 rounded-xl overflow-hidden bg-gray-100 dark:bg-gray-800 flex-shrink-0">
                  {banner.imagen_url
                    ? <img src={banner.imagen_url} alt={banner.titulo} className="w-full h-full object-cover" />
                    : <div className="w-full h-full flex items-center justify-center"><Image className="w-8 h-8 text-gray-300" /></div>
                  }
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-bold text-gray-900 dark:text-white">{banner.titulo || '(Sin título)'}</h3>
                      {banner.subtitulo && <p className="text-sm text-gray-500 dark:text-gray-400">{banner.subtitulo}</p>}
                      <p className="text-xs text-gray-400 mt-1">Orden: {banner.orden}</p>
                    </div>
                    <button onClick={() => toggleActive(banner)}>
                      <Badge color={banner.activo ? 'green' : 'red'}>{banner.activo ? 'Activo' : 'Inactivo'}</Badge>
                    </button>
                  </div>
                </div>
                <div className="flex gap-2 flex-shrink-0">
                  <button onClick={() => openEdit(banner)} className="p-2 rounded-lg text-gray-400 hover:text-brand-500 hover:bg-brand-50 dark:hover:bg-brand-900/20 transition-colors">
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button onClick={() => setDeleteTarget(banner)} className="p-2 rounded-lg text-gray-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => { setModalOpen(false); setEditBanner(null) }} title={editBanner ? 'Editar banner' : 'Nuevo banner'} size="lg">
        <form onSubmit={(e) => { e.preventDefault(); saveMutation.mutate(form) }} className="space-y-4">
          <ImageUpload label="Imagen del banner *" value={form.imagen_url} onChange={url => setForm({ ...form, imagen_url: url })} bucket="banners" />
          <div className="grid grid-cols-2 gap-4">
            <Input label="Título" value={form.titulo} onChange={e => setForm({ ...form, titulo: e.target.value })} className="col-span-2" />
            <Input label="Subtítulo" value={form.subtitulo} onChange={e => setForm({ ...form, subtitulo: e.target.value })} className="col-span-2" />
            <Input label="Link (URL)" value={form.link} onChange={e => setForm({ ...form, link: e.target.value })} placeholder="https://..." className="col-span-2" />
            <div className="space-y-1.5">
              <label className="label">Color de fondo</label>
              <div className="flex items-center gap-2">
                <input type="color" value={form.color_fondo} onChange={e => setForm({ ...form, color_fondo: e.target.value })} className="w-10 h-10 rounded-lg border border-gray-200 cursor-pointer" />
                <span className="text-sm text-gray-500">{form.color_fondo}</span>
              </div>
            </div>
            <div className="space-y-1.5">
              <label className="label">Color de texto</label>
              <div className="flex items-center gap-2">
                <input type="color" value={form.color_texto} onChange={e => setForm({ ...form, color_texto: e.target.value })} className="w-10 h-10 rounded-lg border border-gray-200 cursor-pointer" />
                <span className="text-sm text-gray-500">{form.color_texto}</span>
              </div>
            </div>
            <Input label="Orden" type="number" value={form.orden} onChange={e => setForm({ ...form, orden: Number(e.target.value) })} />
          </div>
          <Toggle checked={form.activo} onChange={v => setForm({ ...form, activo: v })} label="Banner activo" />
          <div className="flex gap-3 pt-4 border-t border-gray-100 dark:border-gray-800">
            <Button type="button" variant="secondary" onClick={() => { setModalOpen(false); setEditBanner(null) }} className="flex-1">Cancelar</Button>
            <Button type="submit" className="flex-1" loading={saveMutation.isPending} disabled={!form.imagen_url}>Guardar banner</Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteMutation.mutate(deleteTarget.id)}
        loading={deleteMutation.isPending}
        title="Eliminar banner"
        description={`¿Eliminar el banner "${deleteTarget?.titulo || '(sin título)'}"?`}
      />
    </div>
  )
}
