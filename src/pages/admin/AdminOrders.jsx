import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import { formatPrice } from '@/lib/utils'
import { Badge, Modal, Button, EmptyState, Spinner } from '@/components/shared/UI'
import { ClipboardList, Eye, Trash2, Package } from 'lucide-react'
import toast from 'react-hot-toast'

const ESTADOS = ['enviado', 'confirmado', 'entregado', 'cancelado']
const ESTADO_COLOR = { enviado: 'blue', confirmado: 'orange', entregado: 'green', cancelado: 'red' }

export default function AdminOrders() {
  const qc = useQueryClient()
  const [selected, setSelected] = useState(null)
  const [filterEstado, setFilterEstado] = useState('all')

  const { data: orders = [], isLoading } = useQuery({
    queryKey: ['orders-admin', filterEstado],
    queryFn: async () => {
      let q = supabase.from('pedidos').select('*').order('created_at', { ascending: false })
      if (filterEstado !== 'all') q = q.eq('estado', filterEstado)
      const { data } = await q.limit(200)
      return data ?? []
    },
  })

  const updateEstado = useMutation({
    mutationFn: async ({ id, estado }) => {
      const { error } = await supabase.from('pedidos').update({ estado }).eq('id', id)
      if (error) throw error
    },
    onSuccess: () => { qc.invalidateQueries(['orders-admin']); toast.success('Estado actualizado') },
  })

  const deleteOrder = useMutation({
    mutationFn: async (id) => {
      const { error } = await supabase.from('pedidos').delete().eq('id', id)
      if (error) throw error
    },
    onSuccess: () => { qc.invalidateQueries(['orders-admin']); toast.success('Pedido eliminado'); setSelected(null) },
  })

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="section-title">Pedidos</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">{orders.length} pedidos</p>
        </div>
        <select className="input w-auto" value={filterEstado} onChange={e => setFilterEstado(e.target.value)}>
          <option value="all">Todos los estados</option>
          {ESTADOS.map(e => <option key={e} value={e}>{e.charAt(0).toUpperCase() + e.slice(1)}</option>)}
        </select>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-16"><Spinner size="lg" /></div>
      ) : orders.length === 0 ? (
        <EmptyState icon={ClipboardList} title="Sin pedidos" description="Los pedidos enviados por WhatsApp aparecerán aquí si los registras manualmente." />
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100 dark:border-gray-800 bg-gray-50 dark:bg-gray-800/50">
                  <th className="text-left px-4 py-3 font-semibold text-gray-600 dark:text-gray-400">Número</th>
                  <th className="text-left px-4 py-3 font-semibold text-gray-600 dark:text-gray-400 hidden md:table-cell">Fecha</th>
                  <th className="text-left px-4 py-3 font-semibold text-gray-600 dark:text-gray-400 hidden sm:table-cell">Cliente</th>
                  <th className="text-right px-4 py-3 font-semibold text-gray-600 dark:text-gray-400">Total</th>
                  <th className="text-center px-4 py-3 font-semibold text-gray-600 dark:text-gray-400">Estado</th>
                  <th className="text-center px-4 py-3 font-semibold text-gray-600 dark:text-gray-400">Ver</th>
                </tr>
              </thead>
              <tbody>
                {orders.map(order => (
                  <tr key={order.id} className="border-b border-gray-50 dark:border-gray-800/50 hover:bg-gray-50 dark:hover:bg-gray-800/30 transition-colors">
                    <td className="px-4 py-3 font-mono font-bold text-brand-600 dark:text-brand-400">{order.numero}</td>
                    <td className="px-4 py-3 text-gray-500 hidden md:table-cell text-xs">
                      {new Date(order.created_at).toLocaleDateString('es-CO', { day: 'numeric', month: 'short', year: 'numeric' })}
                    </td>
                    <td className="px-4 py-3 text-gray-700 dark:text-gray-300 hidden sm:table-cell">{order.cliente_nombre || '—'}</td>
                    <td className="px-4 py-3 text-right font-bold text-gray-900 dark:text-white">{formatPrice(order.total)}</td>
                    <td className="px-4 py-3 text-center">
                      <select
                        value={order.estado}
                        onChange={e => updateEstado.mutate({ id: order.id, estado: e.target.value })}
                        className="text-xs border-0 bg-transparent cursor-pointer font-medium"
                      >
                        {ESTADOS.map(e => <option key={e} value={e}>{e}</option>)}
                      </select>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <button onClick={() => setSelected(order)} className="p-1.5 rounded-lg text-gray-400 hover:text-brand-500 hover:bg-brand-50 dark:hover:bg-brand-900/20 transition-colors">
                        <Eye className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Order detail modal */}
      <Modal open={!!selected} onClose={() => setSelected(null)} title={`Pedido ${selected?.numero}`} size="lg">
        {selected && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-gray-400">Fecha</p>
                <p className="font-medium text-gray-900 dark:text-white">{new Date(selected.created_at).toLocaleString('es-CO')}</p>
              </div>
              <div>
                <p className="text-gray-400">Estado</p>
                <Badge color={ESTADO_COLOR[selected.estado]}>{selected.estado}</Badge>
              </div>
              {selected.cliente_nombre && (
                <div>
                  <p className="text-gray-400">Cliente</p>
                  <p className="font-medium text-gray-900 dark:text-white">{selected.cliente_nombre}</p>
                </div>
              )}
              {selected.cliente_whatsapp && (
                <div>
                  <p className="text-gray-400">WhatsApp</p>
                  <p className="font-medium text-gray-900 dark:text-white">{selected.cliente_whatsapp}</p>
                </div>
              )}
            </div>

            {/* Items */}
            <div>
              <h3 className="font-bold text-gray-900 dark:text-white mb-3">Productos</h3>
              <div className="space-y-2">
                {(selected.items ?? []).map((item, i) => (
                  <div key={i} className="flex items-center gap-3 p-3 rounded-xl bg-gray-50 dark:bg-gray-800">
                    <div className="w-10 h-10 rounded-lg bg-gray-200 dark:bg-gray-700 flex-shrink-0 overflow-hidden">
                      {item.imagen_url
                        ? <img src={item.imagen_url} className="w-full h-full object-cover" />
                        : <Package className="w-5 h-5 text-gray-400 m-auto mt-2.5" />
                      }
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-medium text-gray-900 dark:text-white">{item.nombre}</p>
                      <p className="text-xs text-gray-400">{formatPrice(item.precio)} × {item.cantidad}</p>
                    </div>
                    <p className="font-bold text-brand-600 dark:text-brand-400">{formatPrice(item.precio * item.cantidad)}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex justify-between items-center pt-3 border-t border-gray-100 dark:border-gray-800">
              <span className="font-bold text-gray-900 dark:text-white">Total</span>
              <span className="text-xl font-bold text-brand-600 dark:text-brand-400">{formatPrice(selected.total)}</span>
            </div>

            {selected.notas && (
              <div className="bg-gray-50 dark:bg-gray-800 rounded-xl p-3">
                <p className="text-xs text-gray-400 mb-1">Notas</p>
                <p className="text-sm text-gray-700 dark:text-gray-300">{selected.notas}</p>
              </div>
            )}

            <div className="flex gap-3 pt-2">
              <Button variant="secondary" onClick={() => setSelected(null)} className="flex-1">Cerrar</Button>
              <Button variant="danger" onClick={() => deleteOrder.mutate(selected.id)} loading={deleteOrder.isPending}>
                <Trash2 className="w-4 h-4" />Eliminar
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
