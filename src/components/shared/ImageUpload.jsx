import { useState, useRef } from 'react'
import { supabase } from '@/lib/supabase'
import { Upload, X, Loader2, Image } from 'lucide-react'
import { cn } from '@/lib/utils'
import toast from 'react-hot-toast'

export default function ImageUpload({ value, onChange, bucket = 'productos', folder = '', label = 'Imagen', className }) {
  const [uploading, setUploading] = useState(false)
  const inputRef = useRef()

  const handleFile = async (file) => {
    if (!file) return
    if (!file.type.startsWith('image/')) {
      toast.error('Solo se permiten imágenes')
      return
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error('La imagen no puede superar 5MB')
      return
    }

    setUploading(true)
    try {
      const ext = file.name.split('.').pop()
      const path = `${folder ? folder + '/' : ''}${Date.now()}.${ext}`
      const { error } = await supabase.storage.from(bucket).upload(path, file, { upsert: true })
      if (error) throw error

      const { data } = supabase.storage.from(bucket).getPublicUrl(path)
      onChange(data.publicUrl)
      toast.success('Imagen subida')
    } catch (err) {
      toast.error('Error al subir imagen')
      console.error(err)
    } finally {
      setUploading(false)
    }
  }

  const handleDrop = (e) => {
    e.preventDefault()
    const file = e.dataTransfer.files[0]
    handleFile(file)
  }

  return (
    <div className={cn('space-y-2', className)}>
      {label && <label className="label">{label}</label>}
      <div
        onDrop={handleDrop}
        onDragOver={(e) => e.preventDefault()}
        onClick={() => !uploading && inputRef.current?.click()}
        className={cn(
          'relative border-2 border-dashed rounded-xl overflow-hidden cursor-pointer transition-colors duration-200',
          'border-gray-200 dark:border-gray-700 hover:border-brand-400 dark:hover:border-brand-500',
          uploading && 'cursor-wait'
        )}
      >
        {value ? (
          <div className="relative">
            <img src={value} alt="Preview" className="w-full h-48 object-cover" />
            <button
              onClick={(e) => { e.stopPropagation(); onChange('') }}
              className="absolute top-2 right-2 bg-red-500 text-white rounded-full p-1 hover:bg-red-600 shadow-lg"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-10 text-center px-4">
            {uploading ? (
              <Loader2 className="w-8 h-8 text-brand-500 animate-spin mb-2" />
            ) : (
              <Upload className="w-8 h-8 text-gray-400 mb-2" />
            )}
            <p className="text-sm text-gray-500 dark:text-gray-400">
              {uploading ? 'Subiendo imagen...' : 'Clic o arrastra para subir'}
            </p>
            <p className="text-xs text-gray-400 mt-1">PNG, JPG, WebP — máx 5MB</p>
          </div>
        )}
      </div>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => handleFile(e.target.files[0])}
      />
    </div>
  )
}
