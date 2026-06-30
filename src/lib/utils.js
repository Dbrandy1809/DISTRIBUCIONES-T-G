import { clsx } from 'clsx'

// CSS class merger
export const cn = (...inputs) => clsx(inputs)

// Formatear precio en pesos colombianos
export const formatPrice = (price) => {
  if (!price && price !== 0) return '$0'
  return new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(price)
}

// Calcular descuento %
export const calcDiscount = (original, promo) => {
  if (!original || !promo || promo >= original) return 0
  return Math.round(((original - promo) / original) * 100)
}

// Generar slug desde texto
export const slugify = (text) =>
  text
    .toString()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9 -]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .trim()

// Formatear número de WhatsApp para link
export const whatsappLink = (phone, message) => {
  const clean = phone?.replace(/\D/g, '') ?? ''
  const encoded = encodeURIComponent(message ?? '')
  return `https://wa.me/${clean}?text=${encoded}`
}

// Generar mensaje de pedido para WhatsApp
export const generateOrderMessage = (items, config = {}) => {
  const { intro = 'Hola, deseo realizar el siguiente pedido:', footer = 'Gracias por su atención.' } = config
  
  const lines = [intro, '']
  let total = 0
  
  items.forEach(({ product, quantity }) => {
    const precio = product.precio_promo ?? product.precio
    const subtotal = precio * quantity
    total += subtotal
    lines.push(`• ${product.nombre.trim()} x${quantity} = ${formatPrice(subtotal)}`)
  })
  
  lines.push('')
  lines.push(`*Total: ${formatPrice(total)}*`)
  lines.push('')
  lines.push(footer)
  
  return lines.join('\n')
}

// Debounce para búsqueda
export const debounce = (fn, delay = 300) => {
  let timer
  return (...args) => {
    clearTimeout(timer)
    timer = setTimeout(() => fn(...args), delay)
  }
}

// Truncar texto
export const truncate = (text, length = 50) => {
  if (!text) return ''
  return text.length > length ? text.slice(0, length) + '…' : text
}
