import { useQuery } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import { formatPrice } from '@/lib/utils'
import { Card } from '@/components/shared/UI'
import { Package, Tag, Image, ClipboardList, TrendingUp, CheckCircle, XCircle } from 'lucide-react'
import { Link } from 'react-router-dom'

function StatCard({ label, value, icon: Icon, color, to, sub }) {
  const colorMap = {
    orange: 'from-brand-400 to-brand-600',
    green: 'from-green-400 to-green-600',
    blue: 'from-blue-400 to-blue-600',
    purple: 'from-purple-400 to-purple-600',
  }
  return (
    <Link to={to} className="card p-5 hover:shadow-md transition-all duration-200 hover:-translate-y-0.5 block">
      <div className="flex items-center justify-between mb-4">
        <div className={`w-11 h-11 rounded-xl bg-gradient-to-br ${colorMap[color]} flex items-center justify-center shadow-sm`}>
          <Icon className="w-6 h-6 text-white" />
        </div>
        <TrendingUp className="w-4 h-4 text-gray-300 dark:text-gray-600" />
      </div>
      <p className="text-3xl font-bold text-gray-900 dark:text-white">{value}</p>
      <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">{label}</p>
      {sub && <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">{sub}</p>}
    </Link>
  )
}

export default function AdminDashboard() {
  const { data: stats } = useQuery({
    queryKey: ['admin-stats'],
    queryFn: async () => {
      const [productos, categorias, banners, pedidos] = await Promise.all([
        supabase.from('productos').select('id, activo', { count: 'exact' }),
        supabase.from('categorias').select('id', { count: 'exact' }),
        supabase.from('banners').select('id', { count: 'exact' }),
        supabase.from('pedidos').select('id, total, created_at').gte('created_at', new Date(Date.now() - 30 * 24 * 3600 * 1000).toISOString()),
      ])
      const activos = (productos.data ?? []).filter(p => p.activo).length
      const inactivos = (productos.data ?? []).filter(p => !p.activo).length
      const totalVentas = (pedidos.data ?? []).reduce((s, p) => s + Number(p.total), 0)
      return {
        productos: productos.count ?? 0,
        activos,
        inactivos,
        categorias: categorias.count ?? 0,
        banners: banners.count ?? 0,
        pedidos: pedidos.data?.length ?? 0,
        totalVentas,
      }
    },
  })

  const { data: recentOrders } = useQuery({
    queryKey: ['recent-orders'],
    queryFn: async () => {
      const { data } = await supabase
        .from('pedidos')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(5)
      return data ?? []
    },
  })

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="section-title">Dashboard</h1>
        <p className="text-gray-500 dark:text-gray-400 text-sm mt-1">Resumen general del negocio</p>
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Productos" value={stats?.productos ?? '—'} icon={Package} color="orange" to="/admin/productos" sub={`${stats?.activos ?? 0} activos · ${stats?.inactivos ?? 0} inactivos`} />
        <StatCard label="Categorías" value={stats?.categorias ?? '—'} icon={Tag} color="blue" to="/admin/categorias" />
        <StatCard label="Banners" value={stats?.banners ?? '—'} icon={Image} color="purple" to="/admin/banners" />
        <StatCard label="Pedidos (30d)" value={stats?.pedidos ?? '—'} icon={ClipboardList} color="green" to="/admin/pedidos" sub={stats?.totalVentas ? formatPrice(stats.totalVentas) : ''} />
      </div>

      {/* Quick actions */}
      <div className="grid md:grid-cols-2 gap-4">
        <Card>
          <h2 className="font-bold text-gray-900 dark:text-white mb-4">Acciones rápidas</h2>
          <div className="space-y-2">
            {[
              { to: '/admin/productos', label: 'Agregar nuevo producto', icon: Package },
              { to: '/admin/categorias', label: 'Gestionar categorías', icon: Tag },
              { to: '/admin/banners', label: 'Actualizar banners', icon: Image },
              { to: '/admin/configuracion', label: 'Configurar WhatsApp', icon: ClipboardList },
            ].map(({ to, label, icon: Icon }) => (
              <Link key={to} to={to} className="flex items-center gap-3 p-3 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors group">
                <div className="w-8 h-8 rounded-lg bg-brand-50 dark:bg-brand-900/20 flex items-center justify-center">
                  <Icon className="w-4 h-4 text-brand-500" />
                </div>
                <span className="text-sm font-medium text-gray-700 dark:text-gray-300 group-hover:text-brand-600 dark:group-hover:text-brand-400 transition-colors">{label}</span>
              </Link>
            ))}
          </div>
        </Card>

        <Card>
          <h2 className="font-bold text-gray-900 dark:text-white mb-4">Últimos pedidos</h2>
          {recentOrders?.length === 0 ? (
            <p className="text-sm text-gray-400 dark:text-gray-500 text-center py-6">Sin pedidos aún</p>
          ) : (
            <div className="space-y-3">
              {recentOrders?.map(order => (
                <div key={order.id} className="flex items-center justify-between p-3 rounded-xl bg-gray-50 dark:bg-gray-800">
                  <div>
                    <p className="text-sm font-bold text-gray-900 dark:text-white">{order.numero}</p>
                    <p className="text-xs text-gray-400">{new Date(order.created_at).toLocaleDateString('es-CO')}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold text-brand-600 dark:text-brand-400">{formatPrice(order.total)}</p>
                    <p className={`text-xs ${order.estado === 'entregado' ? 'text-green-500' : 'text-gray-400'}`}>{order.estado}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  )
}
