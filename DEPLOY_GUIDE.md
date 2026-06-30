# 🚀 Guía Completa de Despliegue — Distribuciones T&G

## Índice
1. [Arquitectura del Sistema](#arquitectura)
2. [Configurar Supabase](#supabase)
3. [Configurar el Proyecto Local](#local)
4. [Desplegar en Netlify](#netlify)
5. [Crear Admin Inicial](#admin)
6. [Importar Productos Excel](#importar)
7. [Guía de Mantenimiento](#mantenimiento)
8. [Solución de Problemas](#problemas)

---

## 1. Arquitectura del Sistema {#arquitectura}

```
┌─────────────────────────────────────────────────────────┐
│                  FRONTEND (Netlify)                     │
│                React + Vite + Tailwind                  │
│                                                         │
│  /              → Catálogo (público)                    │
│  /login         → Login admin                           │
│  /admin         → Panel administrativo (protegido)      │
│  /admin/productos                                       │
│  /admin/categorias                                      │
│  /admin/banners                                         │
│  /admin/pedidos                                         │
│  /admin/configuracion                                   │
└─────────────┬───────────────────────────────────────────┘
              │ HTTPS / REST / Realtime
┌─────────────▼───────────────────────────────────────────┐
│                 BACKEND (Supabase)                      │
│                                                         │
│  Auth       → Email + Password + JWT                    │
│  Database   → PostgreSQL + RLS                          │
│  Storage    → Imágenes productos/banners/logos          │
│  API        → Auto-generada por Supabase                │
└─────────────────────────────────────────────────────────┘
```

### Tablas de Base de Datos
| Tabla | Descripción | RLS |
|-------|-------------|-----|
| `usuarios` | Perfiles de usuario con roles | Solo el propio usuario o admin |
| `roles` | admin / cliente | Lectura pública |
| `productos` | Catálogo completo (603 importados) | Lectura pública activos; escritura solo admin |
| `categorias` | Categorías con ícono y orden | Lectura pública activas; escritura solo admin |
| `banners` | Banners del catálogo | Lectura pública activos; escritura solo admin |
| `configuraciones` | Todos los ajustes del sitio | Lectura pública; escritura solo admin |
| `pedidos` | Registro de pedidos enviados | Solo admin puede leer; inserción pública |

### Storage Buckets
| Bucket | Uso | Acceso |
|--------|-----|--------|
| `productos` | Imágenes de productos | Público |
| `banners` | Imágenes de banners | Público |
| `config` | Logo y otras imágenes de configuración | Público |

---

## 2. Configurar Supabase {#supabase}

### Paso 1: Crear Proyecto
1. Ve a **https://supabase.com** y crea una cuenta
2. Haz clic en **"New Project"**
3. Llena:
   - **Name:** `distribuciones-tg`
   - **Database Password:** Genera una contraseña fuerte (guárdala)
   - **Region:** `South America (São Paulo)` (la más cercana a Colombia)
4. Espera ~2 minutos a que se cree

### Paso 2: Ejecutar el Schema SQL
1. En el panel de Supabase, ve a **SQL Editor** (ícono de base de datos)
2. Haz clic en **"New query"**
3. Copia y pega el contenido de `supabase/schema.sql`
4. Haz clic en **"Run"** (Ctrl+Enter)
5. Deberías ver: `Success. No rows returned`

### Paso 3: Ejecutar el Seed (Productos)
1. En SQL Editor, crea otra query nueva
2. Copia y pega el contenido de `supabase/seed.sql`
3. Ejecuta con **"Run"**
4. Esto importará los **603 productos** del archivo Excel

### Paso 4: Crear Buckets de Storage
1. Ve a **Storage** en el menú lateral
2. Haz clic en **"New bucket"** y crea:
   - `productos` → ✅ Public bucket
   - `banners` → ✅ Public bucket  
   - `config` → ✅ Public bucket
3. Para cada bucket, ve a **Policies** y agrega:
   ```sql
   -- Lectura pública
   CREATE POLICY "public_read" ON storage.objects
     FOR SELECT USING (bucket_id = 'productos');
   
   -- Solo admin puede subir/borrar
   CREATE POLICY "admin_insert" ON storage.objects
     FOR INSERT WITH CHECK (bucket_id = 'productos' AND is_admin());
   
   CREATE POLICY "admin_delete" ON storage.objects
     FOR DELETE USING (bucket_id = 'productos' AND is_admin());
   ```
   (Repite para los buckets `banners` y `config`)

### Paso 5: Obtener Credenciales
1. Ve a **Settings → API**
2. Copia:
   - **Project URL** → `https://xxxxx.supabase.co`
   - **anon public** key → `eyJhbGciOi...` (la clave pública)
3. **NUNCA compartas la `service_role` key**

---

## 3. Configurar el Proyecto Local {#local}

### Requisitos
- Node.js 18+ (recomendado: [instalar con nvm](https://github.com/nvm-sh/nvm))
- npm 9+ o yarn

### Instalación
```bash
# 1. Entra a la carpeta del proyecto
cd distribuciones-tg

# 2. Instala dependencias
npm install

# 3. Crea el archivo de entorno
cp .env.example .env.local

# 4. Edita .env.local con tus credenciales
nano .env.local
# O con VS Code:
code .env.local
```

### Contenido de `.env.local`
```env
VITE_SUPABASE_URL=https://TU_PROYECTO.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

### Ejecutar en modo desarrollo
```bash
npm run dev
# Abre: http://localhost:5173
```

### Build para producción
```bash
npm run build
# Genera carpeta: dist/
```

---

## 4. Desplegar en Netlify {#netlify}

### Opción A: Drag & Drop (más rápido)
1. Ejecuta `npm run build`
2. Ve a **https://netlify.com** y crea una cuenta
3. En el dashboard, arrastra la carpeta `dist/` al área de deploy
4. Tu sitio estará live en segundos

### Opción B: GitHub + Auto-deploy (recomendado)
1. Sube el proyecto a GitHub:
   ```bash
   git init
   git add .
   git commit -m "🚀 Initial commit - Distribuciones T&G"
   git remote add origin https://github.com/TU_USUARIO/distribuciones-tg.git
   git push -u origin main
   ```

2. En Netlify:
   - **"Add new site" → "Import an existing project"**
   - Conecta tu cuenta de GitHub
   - Selecciona el repositorio
   - Configura:
     - **Branch:** `main`
     - **Build command:** `npm run build`
     - **Publish directory:** `dist`

3. **Agregar variables de entorno en Netlify:**
   - Ve a **Site settings → Environment variables**
   - Agrega:
     ```
     VITE_SUPABASE_URL = https://tu-proyecto.supabase.co
     VITE_SUPABASE_ANON_KEY = eyJ...
     ```
   - Haz clic en **"Trigger deploy"** para redesplegar con las variables

4. **Dominio personalizado (opcional):**
   - Ve a **Domain settings**
   - Agrega tu dominio y configura los DNS

### Verificar el despliegue
- ✅ La página principal carga el catálogo
- ✅ La búsqueda funciona
- ✅ `/login` muestra el formulario de login

---

## 5. Crear Admin Inicial {#admin}

### Método 1: Desde Supabase Auth (recomendado)
1. En Supabase, ve a **Authentication → Users**
2. Haz clic en **"Add user"**
3. Ingresa:
   - **Email:** `admin@distribuciones-tg.com`
   - **Password:** Una contraseña segura (mínimo 8 chars)
   - ✅ **"Auto confirm user"**
4. Copia el **UUID** del usuario creado
5. En **SQL Editor**, ejecuta:
   ```sql
   -- Actualizar el rol a admin (reemplaza el UUID)
   UPDATE usuarios
   SET rol = 'admin', nombre = 'Administrador'
   WHERE id = 'PEGA-EL-UUID-AQUI';
   ```

### Método 2: Script SQL directo
```sql
-- Después de crear el usuario en Auth, ejecuta:
INSERT INTO usuarios (id, email, nombre, rol)
SELECT id, email, 'Administrador', 'admin'
FROM auth.users
WHERE email = 'admin@distribuciones-tg.com'
ON CONFLICT (id) DO UPDATE SET rol = 'admin';
```

### Verificar acceso admin
1. Ve a `https://tu-sitio.netlify.app/login`
2. Inicia sesión con el email y contraseña del admin
3. Deberías ser redirigido a `/admin`
4. En el catálogo verás el ícono ⚙️ en el navbar

---

## 6. Importar Productos del Excel {#importar}

Los productos ya fueron importados automáticamente con el archivo `supabase/seed.sql`.

### Para importar productos nuevos desde Excel:
1. Abre el archivo Excel y exporta como CSV
2. Usa el siguiente script Python para generar el SQL:

```python
import pandas as pd

df = pd.read_csv('productos.csv')
for _, row in df.iterrows():
    print(f"""
INSERT INTO productos (nombre, codigo, precio, marca, activo)
VALUES ('{row['nombre']}', '{row['codigo']}', {row['precio']}, '{row['marca']}', TRUE)
ON CONFLICT (codigo) DO UPDATE SET
  precio = EXCLUDED.precio,
  nombre = EXCLUDED.nombre;
""")
```

### O usa el Panel Admin:
Cada producto se puede agregar desde `/admin/productos` → **"+ Nuevo producto"**

---

## 7. Guía de Mantenimiento {#mantenimiento}

### Agregar un producto
1. Ve a `/admin/productos`
2. Haz clic en **"+ Nuevo producto"**
3. Llena el formulario (nombre, código, precio son obligatorios)
4. Sube una imagen (opcional pero recomendado)
5. Haz clic en **"Guardar producto"**

### Subir imagen a un producto
- En el formulario del producto, en **"Imagen principal"** arrastra o haz clic
- La imagen se sube automáticamente a Supabase Storage
- Se acepta PNG, JPG, WebP hasta 5MB

### Editar precio o información
1. En la tabla de productos, haz clic en el ícono ✏️
2. Modifica lo que necesites
3. Guarda

### Activar/Desactivar un producto
- En la tabla, haz clic directamente en el badge **"Activo"** o **"Inactivo"**
- El cambio es inmediato

### Cambiar número de WhatsApp
1. Ve a `/admin/configuracion`
2. En la sección **"Contacto"**, edita el campo **WhatsApp**
3. Formato: código de país + número (sin +, sin guiones)
   - Ejemplo Colombia: `573001234567`
4. Haz clic en **"Guardar cambios"**

### Personalizar mensajes de pedido
1. Ve a `/admin/configuracion`
2. Sección **"Mensajes de WhatsApp"**
3. Edita el mensaje de inicio y cierre
4. La vista previa se actualiza en tiempo real

### Actualizar banners
1. Ve a `/admin/banners`
2. Edita un banner existente o crea uno nuevo
3. La imagen del banner es el elemento principal
4. Puedes reordenar activando/desactivando según necesites

---

## 8. Solución de Problemas {#problemas}

### El login no funciona
- Verifica que el usuario exista en Supabase Auth → Users
- Verifica que el usuario tenga `rol = 'admin'` en la tabla `usuarios`
- Revisa que las variables de entorno estén bien configuradas en Netlify

### Las imágenes no se suben
- Verifica que los buckets `productos`, `banners`, `config` existan en Supabase Storage
- Verifica que los buckets sean **públicos**
- Revisa las políticas RLS del bucket

### Los productos no aparecen en el catálogo
- Verifica que tengan `activo = TRUE` en la base de datos
- Revisa en `/admin/productos` que los filtros no estén aplicados

### Error "relation does not exist"
- El schema SQL no se ejecutó correctamente
- Ve a Supabase SQL Editor y ejecuta `supabase/schema.sql` nuevamente

### El sitio en Netlify da error 404 al recargar
- Verifica que el archivo `netlify.toml` esté en la raíz del proyecto
- La regla `[[redirects]]` maneja el routing de React (SPA)

### Las búsquedas son lentas
- Verifica que los índices estén creados (incluidos en el schema)
- Para más de 10.000 productos, considera Supabase Full-Text Search

---

## Stack Técnico Completo

| Tecnología | Versión | Uso |
|------------|---------|-----|
| React | 18.3 | UI framework |
| Vite | 5.3 | Build tool |
| TailwindCSS | 3.4 | Styling |
| Supabase JS | 2.43 | Backend client |
| React Query | 5.45 | Server state management |
| Zustand | 4.5 | Client state (cart, auth) |
| React Router | 6.24 | Routing |
| React Hot Toast | 2.4 | Notificaciones |
| Lucide React | 0.383 | Íconos |

---

## Seguridad Implementada

- ✅ **RLS (Row Level Security)** en todas las tablas
- ✅ **JWT tokens** para autenticación (manejado por Supabase)
- ✅ **Rutas protegidas** en el frontend (`AdminRoute`)
- ✅ **Función `is_admin()`** a nivel de base de datos
- ✅ **Headers de seguridad** en Netlify (`X-Frame-Options`, `X-XSS-Protection`, etc.)
- ✅ **Variables de entorno** para credenciales sensibles
- ✅ **Storage policies** para subida de imágenes solo por admins
- ✅ **Sesión persistente** con auto-refresh de tokens

---

*Desarrollado para Distribuciones T&G — Barranquilla, Colombia*  
*Stack: React + Vite + Supabase + TailwindCSS + Netlify*
