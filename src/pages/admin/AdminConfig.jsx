import { useState, useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import { Button, Input, Textarea, Card } from '@/components/shared/UI'
import ImageUpload from '@/components/shared/ImageUpload'
import { Save, Building2, Phone, Palette, Share2, MessageSquare, Clock } from 'lucide-react'
import toast from 'react-hot-toast'

function Section({ icon: Icon, title, children }) {
  return (
    <Card>
      <div className="flex items-center gap-3 mb-5 pb-4 border-b border-gray-100 dark:border-gray-800">
        <div className="w-9 h-9 bg-brand-50 dark:bg-brand-900/20 rounded-xl flex items-center justify-center">
          <Icon className="w-5 h-5 text-brand-600 dark:text-brand-400" />
        </div>
        <h2 className="font-bold text-gray-900 dark:text-white">{title}</h2>
      </div>
      {children}
    </Card>
  )
}

export default function AdminConfig() {
  const qc = useQueryClient()
  const [values, setValues] = useState({})
  const [dirty, setDirty] = useState(false)

  const { data: configs = [], isLoading } = useQuery({
    queryKey: ['config-admin'],
    queryFn: async () => {
      const { data } = await supabase.from('configuraciones').select('*')
      return data ?? []
    },
  })

  useEffect(() => {
    if (configs.length) {
      const map = Object.fromEntries(configs.map(c => [c.clave, c.valor ?? '']))
      setValues(map)
      setDirty(false)
    }
  }, [configs])

  const set = (key, val) => {
    setValues(v => ({ ...v, [key]: val }))
    setDirty(true)
  }

  const saveMutation = useMutation({
    mutationFn: async () => {
      const updates = Object.entries(values).map(([clave, valor]) =>
        supabase.from('configuraciones').upsert({ clave, valor }, { onConflict: 'clave' })
      )
      await Promise.all(updates)
    },
    onSuccess: () => {
      qc.invalidateQueries(['config'])
      qc.invalidateQueries(['config-admin'])
      toast.success('Configuración guardada')
      setDirty(false)
    },
    onError: () => toast.error('Error al guardar'),
  })

  if (isLoading) return <div className="flex justify-center py-16"><div className="w-8 h-8 border-4 border-brand-500 border-t-transparent rounded-full animate-spin" /></div>

  return (
    <div className="space-y-6 animate-fade-in max-w-3xl">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="section-title">Configuración</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">Personaliza tu catálogo digital</p>
        </div>
        <Button onClick={() => saveMutation.mutate()} loading={saveMutation.isPending} disabled={!dirty}>
          <Save className="w-4 h-4" />
          {dirty ? 'Guardar cambios' : 'Sin cambios'}
        </Button>
      </div>

      {/* Empresa */}
      <Section icon={Building2} title="Información de la empresa">
        <div className="space-y-4">
          <ImageUpload label="Logo" value={values.empresa_logo} onChange={url => set('empresa_logo', url)} bucket="config" folder="logos" />
          <Input label="Nombre de la empresa" value={values.empresa_nombre ?? ''} onChange={e => set('empresa_nombre', e.target.value)} />
          <Input label="Título del catálogo" value={values.catalogo_titulo ?? ''} onChange={e => set('catalogo_titulo', e.target.value)} />
          <Input label="Subtítulo del catálogo" value={values.catalogo_subtitulo ?? ''} onChange={e => set('catalogo_subtitulo', e.target.value)} />
          <Input label="Dirección" value={values.empresa_direccion ?? ''} onChange={e => set('empresa_direccion', e.target.value)} />
        </div>
      </Section>

      {/* Contacto */}
      <Section icon={Phone} title="Contacto">
        <div className="grid grid-cols-2 gap-4">
          <Input label="WhatsApp (con código país)" value={values.empresa_whatsapp ?? ''} onChange={e => set('empresa_whatsapp', e.target.value)} placeholder="573001234567" className="col-span-2" />
          <Input label="Correo electrónico" value={values.empresa_email ?? ''} onChange={e => set('empresa_email', e.target.value)} type="email" className="col-span-2" />
        </div>
      </Section>

      {/* Horarios */}
      <Section icon={Clock} title="Horarios">
        <Input label="Horario de atención" value={values.empresa_horario ?? ''} onChange={e => set('empresa_horario', e.target.value)} placeholder="Lun-Vie 8am-6pm | Sáb 8am-2pm" />
      </Section>

      {/* Mensajes WhatsApp */}
      <Section icon={MessageSquare} title="Mensajes de WhatsApp">
        <div className="space-y-4">
          <Textarea
            label="Mensaje de inicio del pedido"
            value={values.whatsapp_mensaje ?? ''}
            onChange={e => set('whatsapp_mensaje', e.target.value)}
            rows={3}
            placeholder="Hola, deseo realizar el siguiente pedido:"
          />
          <Textarea
            label="Mensaje de cierre del pedido"
            value={values.whatsapp_footer ?? ''}
            onChange={e => set('whatsapp_footer', e.target.value)}
            rows={2}
            placeholder="Gracias por preferirnos 🧡"
          />
          <div className="bg-green-50 dark:bg-green-900/10 border border-green-200 dark:border-green-800 rounded-xl p-4">
            <p className="text-xs font-medium text-green-700 dark:text-green-400 mb-2">Vista previa del mensaje:</p>
            <p className="text-xs text-gray-600 dark:text-gray-300 whitespace-pre-wrap font-mono">
{`${values.whatsapp_mensaje ?? ''}

• Producto A x2 = $5.000
• Producto B x3 = $12.000

*Total: $17.000*

${values.whatsapp_footer ?? ''}`}
            </p>
          </div>
        </div>
      </Section>

      {/* Redes Sociales */}
      <Section icon={Share2} title="Redes Sociales">
        <div className="space-y-4">
          <Input label="Facebook (URL)" value={values.facebook ?? ''} onChange={e => set('facebook', e.target.value)} placeholder="https://facebook.com/tupagina" />
          <Input label="Instagram (URL)" value={values.instagram ?? ''} onChange={e => set('instagram', e.target.value)} placeholder="https://instagram.com/tuperfil" />
          <Input label="TikTok (URL)" value={values.tiktok ?? ''} onChange={e => set('tiktok', e.target.value)} placeholder="https://tiktok.com/@tuperfil" />
        </div>
      </Section>

      {/* Apariencia */}
      <Section icon={Palette} title="Apariencia">
        <div className="grid grid-cols-3 gap-4">
          {[
            { key: 'color_primario', label: 'Color primario' },
            { key: 'color_secundario', label: 'Color secundario' },
            { key: 'color_acento', label: 'Color de acento' },
          ].map(({ key, label }) => (
            <div key={key} className="space-y-2">
              <label className="label">{label}</label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={values[key] ?? '#f97316'}
                  onChange={e => set(key, e.target.value)}
                  className="w-12 h-10 rounded-xl border border-gray-200 dark:border-gray-700 cursor-pointer overflow-hidden"
                />
                <span className="text-xs text-gray-500 font-mono">{values[key]}</span>
              </div>
            </div>
          ))}
        </div>
        <p className="text-xs text-gray-400 dark:text-gray-500 mt-3">
          Los cambios de color requieren recargar la página para aplicarse completamente.
        </p>
      </Section>

      {/* Save button at bottom */}
      <div className="flex justify-end pb-6">
        <Button onClick={() => saveMutation.mutate()} loading={saveMutation.isPending} disabled={!dirty} size="lg">
          <Save className="w-4 h-4" />
          Guardar toda la configuración
        </Button>
      </div>
    </div>
  )
}
