import { useEffect } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import { useAuthStore } from '@/store/authStore'

// Pages - Catalog
import CatalogPage from '@/pages/catalog/CatalogPage'
import LoginPage from '@/pages/LoginPage'

// Pages - Admin
import AdminLayout from '@/pages/admin/AdminLayout'
import AdminDashboard from '@/pages/admin/AdminDashboard'
import AdminProducts from '@/pages/admin/AdminProducts'
import AdminCategories from '@/pages/admin/AdminCategories'
import AdminBanners from '@/pages/admin/AdminBanners'
import AdminConfig from '@/pages/admin/AdminConfig'
import AdminOrders from '@/pages/admin/AdminOrders'

// Guards
import ProtectedRoute from '@/components/shared/ProtectedRoute'
import AdminRoute from '@/components/shared/AdminRoute'

export default function App() {
  const { initialize, loading } = useAuthStore()

  useEffect(() => {
    // Apply saved dark mode preference
    const darkPref = localStorage.getItem('tg-dark-mode')
    if (darkPref === 'true') document.documentElement.classList.add('dark')
    initialize()
  }, [])

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-950">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-brand-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-gray-500 dark:text-gray-400 text-sm">Cargando...</p>
        </div>
      </div>
    )
  }

  return (
    <Routes>
      {/* Catálogo público */}
      <Route path="/" element={<CatalogPage />} />

      {/* Login */}
      <Route path="/login" element={<LoginPage />} />

      {/* Panel administrativo - solo admins */}
      <Route
        path="/admin"
        element={
          <AdminRoute>
            <AdminLayout />
          </AdminRoute>
        }
      >
        <Route index element={<AdminDashboard />} />
        <Route path="productos" element={<AdminProducts />} />
        <Route path="categorias" element={<AdminCategories />} />
        <Route path="banners" element={<AdminBanners />} />
        <Route path="pedidos" element={<AdminOrders />} />
        <Route path="configuracion" element={<AdminConfig />} />
      </Route>

      {/* Fallback */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
