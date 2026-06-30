import { useState, useEffect } from 'react'
import { Moon, Sun } from 'lucide-react'
import { cn } from '@/lib/utils'

export default function DarkModeToggle({ className }) {
  const [dark, setDark] = useState(() => {
    return localStorage.getItem('tg-dark-mode') === 'true' ||
      (!localStorage.getItem('tg-dark-mode') && window.matchMedia('(prefers-color-scheme: dark)').matches)
  })

  useEffect(() => {
    if (dark) {
      document.documentElement.classList.add('dark')
    } else {
      document.documentElement.classList.remove('dark')
    }
    localStorage.setItem('tg-dark-mode', dark)
  }, [dark])

  return (
    <button
      onClick={() => setDark(!dark)}
      className={cn(
        'p-2.5 rounded-xl transition-colors duration-200',
        'bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700',
        'text-gray-600 dark:text-gray-300',
        className
      )}
      title={dark ? 'Modo claro' : 'Modo oscuro'}
    >
      {dark ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
    </button>
  )
}
