import { useState } from 'react'
import { useNavigate, Navigate } from 'react-router-dom'
import { useAuthStore } from '@/store/authStore'
import { Button, Input } from '@/components/shared/UI'
import DarkModeToggle from '@/components/shared/DarkModeToggle'
import toast from 'react-hot-toast'
import { Mail, Lock, Eye, EyeOff, ShoppingBag } from 'lucide-react'

export default function LoginPage() {
  const { login, resetPassword, user, isAdmin } = useAuthStore()
  const navigate = useNavigate()
  const [form, setForm] = useState({ email: '', password: '' })
  const [showPass, setShowPass] = useState(false)
  const [loading, setLoading] = useState(false)
  const [mode, setMode] = useState('login') // 'login' | 'forgot'

  if (user) return <Navigate to={isAdmin ? '/admin' : '/'} replace />

  const handleLogin = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      await login(form.email, form.password)
      toast.success('¡Bienvenido!')
      navigate('/admin')
    } catch (err) {
      toast.error('Credenciales incorrectas')
    } finally {
      setLoading(false)
    }
  }

  const handleReset = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      await resetPassword(form.email)
      toast.success('Revisa tu correo para restablecer la contraseña')
      setMode('login')
    } catch {
      toast.error('Error al enviar el correo')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-br from-gray-50 via-white to-brand-50 dark:from-gray-950 dark:via-gray-900 dark:to-gray-900 px-4">
      <div className="absolute top-4 right-4">
        <DarkModeToggle />
      </div>

      <div className="w-full max-w-md animate-slide-up">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-brand-gradient rounded-2xl shadow-lg mb-4">
            <ShoppingBag className="w-8 h-8 text-white" />
          </div>
          <h1 className="font-display text-3xl font-bold text-gray-900 dark:text-white">
            Distribuciones <span className="text-gradient">T&G</span>
          </h1>
          <p className="text-gray-500 dark:text-gray-400 mt-1 text-sm">Panel de administración</p>
        </div>

        {/* Card */}
        <div className="card p-8 shadow-xl">
          {mode === 'login' ? (
            <>
              <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-6">Iniciar sesión</h2>
              <form onSubmit={handleLogin} className="space-y-5">
                <div className="space-y-1.5">
                  <label className="label">Correo electrónico</label>
                  <div className="relative">
                    <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <input
                      type="email"
                      className="input pl-10"
                      placeholder="admin@empresa.com"
                      value={form.email}
                      onChange={e => setForm({ ...form, email: e.target.value })}
                      required
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="label">Contraseña</label>
                  <div className="relative">
                    <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <input
                      type={showPass ? 'text' : 'password'}
                      className="input pl-10 pr-10"
                      placeholder="••••••••"
                      value={form.password}
                      onChange={e => setForm({ ...form, password: e.target.value })}
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPass(!showPass)}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                    >
                      {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <Button type="submit" className="w-full" size="lg" loading={loading}>
                  Ingresar
                </Button>

                <button
                  type="button"
                  onClick={() => setMode('forgot')}
                  className="w-full text-center text-sm text-brand-600 hover:text-brand-700 dark:text-brand-400"
                >
                  ¿Olvidaste tu contraseña?
                </button>
              </form>
            </>
          ) : (
            <>
              <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-2">Recuperar contraseña</h2>
              <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">Te enviaremos un enlace a tu correo.</p>
              <form onSubmit={handleReset} className="space-y-5">
                <div className="space-y-1.5">
                  <label className="label">Correo electrónico</label>
                  <div className="relative">
                    <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <input
                      type="email"
                      className="input pl-10"
                      placeholder="tu@correo.com"
                      value={form.email}
                      onChange={e => setForm({ ...form, email: e.target.value })}
                      required
                    />
                  </div>
                </div>
                <Button type="submit" className="w-full" size="lg" loading={loading}>
                  Enviar enlace
                </Button>
                <button
                  type="button"
                  onClick={() => setMode('login')}
                  className="w-full text-center text-sm text-gray-500 hover:text-gray-700 dark:text-gray-400"
                >
                  ← Volver al inicio de sesión
                </button>
              </form>
            </>
          )}
        </div>

        <p className="text-center text-xs text-gray-400 mt-6">
          © 2025 Distribuciones T&G — Todos los derechos reservados
        </p>
      </div>
    </div>
  )
}
