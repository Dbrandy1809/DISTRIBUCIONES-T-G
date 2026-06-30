-- ============================================================
-- DISTRIBUCIONES T&G - Esquema Completo de Base de Datos
-- Supabase PostgreSQL
-- ============================================================

-- Extensiones necesarias
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================
-- TABLA: roles
-- ============================================================
CREATE TABLE IF NOT EXISTS roles (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  nombre TEXT NOT NULL UNIQUE, -- 'admin' | 'cliente'
  descripcion TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

INSERT INTO roles (nombre, descripcion) VALUES
  ('admin', 'Administrador con acceso total'),
  ('cliente', 'Cliente con acceso al catálogo')
ON CONFLICT (nombre) DO NOTHING;

-- ============================================================
-- TABLA: usuarios (extiende auth.users de Supabase)
-- ============================================================
CREATE TABLE IF NOT EXISTS usuarios (
  id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  email TEXT NOT NULL,
  nombre TEXT,
  rol TEXT NOT NULL DEFAULT 'cliente' REFERENCES roles(nombre),
  activo BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- TABLA: configuraciones
-- ============================================================
CREATE TABLE IF NOT EXISTS configuraciones (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  clave TEXT NOT NULL UNIQUE,
  valor TEXT,
  tipo TEXT DEFAULT 'texto', -- texto | imagen | color | json
  grupo TEXT DEFAULT 'general', -- general | apariencia | contacto | redes | mensajes
  descripcion TEXT,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Configuración inicial
INSERT INTO configuraciones (clave, valor, tipo, grupo, descripcion) VALUES
  ('empresa_nombre', 'Distribuciones T&G', 'texto', 'general', 'Nombre de la empresa'),
  ('empresa_logo', '', 'imagen', 'general', 'URL del logo'),
  ('empresa_whatsapp', '573001234567', 'texto', 'contacto', 'Número WhatsApp (con código país)'),
  ('empresa_email', 'contacto@distribuciones-tg.com', 'texto', 'contacto', 'Correo de contacto'),
  ('empresa_direccion', 'Barranquilla, Atlántico, Colombia', 'texto', 'contacto', 'Dirección'),
  ('empresa_horario', 'Lun-Vie 8am-6pm | Sáb 8am-2pm', 'texto', 'contacto', 'Horarios de atención'),
  ('color_primario', '#f97316', 'color', 'apariencia', 'Color primario del sitio'),
  ('color_secundario', '#1e293b', 'color', 'apariencia', 'Color secundario'),
  ('color_acento', '#fb923c', 'color', 'apariencia', 'Color de acento'),
  ('facebook', '', 'texto', 'redes', 'URL Facebook'),
  ('instagram', '', 'texto', 'redes', 'URL Instagram'),
  ('tiktok', '', 'texto', 'redes', 'URL TikTok'),
  ('whatsapp_mensaje', 'Hola, deseo realizar el siguiente pedido desde el catálogo:', 'texto', 'mensajes', 'Mensaje inicial del pedido WhatsApp'),
  ('whatsapp_footer', 'Gracias por preferir Distribuciones T&G 🧡', 'texto', 'mensajes', 'Mensaje final del pedido WhatsApp'),
  ('catalogo_titulo', 'Catálogo Digital', 'texto', 'general', 'Título del catálogo'),
  ('catalogo_subtitulo', 'Confitería y distribución al por mayor', 'texto', 'general', 'Subtítulo del catálogo'),
  ('modo_oscuro_defecto', 'false', 'texto', 'apariencia', 'Modo oscuro por defecto')
ON CONFLICT (clave) DO NOTHING;

-- ============================================================
-- TABLA: categorias
-- ============================================================
CREATE TABLE IF NOT EXISTS categorias (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  nombre TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  descripcion TEXT,
  imagen_url TEXT,
  icono TEXT, -- emoji o nombre de icono
  orden INTEGER DEFAULT 0,
  activo BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

INSERT INTO categorias (nombre, slug, icono, orden) VALUES
  ('Confitería', 'confiteria', '🍬', 1),
  ('Artesanales', 'artesanales', '🏠', 2),
  ('Caramelos', 'caramelos', '🍭', 3),
  ('Dulces', 'dulces', '🍫', 4),
  ('Importados', 'importados', '🌍', 5),
  ('Menaje', 'menaje', '🛒', 6),
  ('Alimentos', 'alimentos', '🥜', 7),
  ('Variedad', 'variedad', '⭐', 8),
  ('General', 'general', '📦', 9)
ON CONFLICT (slug) DO NOTHING;

-- ============================================================
-- TABLA: productos
-- ============================================================
CREATE TABLE IF NOT EXISTS productos (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  nombre TEXT NOT NULL,
  codigo TEXT NOT NULL UNIQUE,
  categoria_id UUID REFERENCES categorias(id) ON DELETE SET NULL,
  subcategoria TEXT,
  precio NUMERIC(12, 2) NOT NULL DEFAULT 0,
  precio_promo NUMERIC(12, 2),
  imagen_url TEXT,
  galeria JSONB DEFAULT '[]'::jsonb, -- array de URLs
  marca TEXT,
  descripcion TEXT,
  stock INTEGER DEFAULT 0,
  unidad TEXT DEFAULT 'unidad', -- unidad | caja | paquete | etc
  activo BOOLEAN DEFAULT TRUE,
  destacado BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Índices para búsqueda rápida
CREATE INDEX IF NOT EXISTS idx_productos_nombre ON productos USING GIN (to_tsvector('spanish', nombre));
CREATE INDEX IF NOT EXISTS idx_productos_codigo ON productos(codigo);
CREATE INDEX IF NOT EXISTS idx_productos_categoria ON productos(categoria_id);
CREATE INDEX IF NOT EXISTS idx_productos_activo ON productos(activo);
CREATE INDEX IF NOT EXISTS idx_productos_marca ON productos(marca);

-- ============================================================
-- TABLA: banners
-- ============================================================
CREATE TABLE IF NOT EXISTS banners (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  titulo TEXT,
  subtitulo TEXT,
  imagen_url TEXT NOT NULL,
  imagen_movil_url TEXT,
  link TEXT,
  color_fondo TEXT DEFAULT '#f97316',
  color_texto TEXT DEFAULT '#ffffff',
  orden INTEGER DEFAULT 0,
  activo BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Banner inicial de muestra
INSERT INTO banners (titulo, subtitulo, imagen_url, orden, activo) VALUES
  ('🍬 Distribuciones T&G', 'Tu distribuidor de confianza en Barranquilla', '', 1, TRUE)
ON CONFLICT DO NOTHING;

-- ============================================================
-- TABLA: pedidos (registro de pedidos enviados)
-- ============================================================
CREATE TABLE IF NOT EXISTS pedidos (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  numero TEXT NOT NULL UNIQUE,
  cliente_nombre TEXT,
  cliente_whatsapp TEXT,
  items JSONB NOT NULL DEFAULT '[]'::jsonb,
  total NUMERIC(12, 2) NOT NULL DEFAULT 0,
  estado TEXT DEFAULT 'enviado', -- enviado | confirmado | entregado | cancelado
  notas TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_pedidos_estado ON pedidos(estado);
CREATE INDEX IF NOT EXISTS idx_pedidos_created_at ON pedidos(created_at DESC);

-- ============================================================
-- FUNCIONES Y TRIGGERS
-- ============================================================

-- Auto-update updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_usuarios_updated_at BEFORE UPDATE ON usuarios
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER trg_productos_updated_at BEFORE UPDATE ON productos
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER trg_categorias_updated_at BEFORE UPDATE ON categorias
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER trg_banners_updated_at BEFORE UPDATE ON banners
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER trg_configuraciones_updated_at BEFORE UPDATE ON configuraciones
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Función para crear usuario en tabla usuarios al registrarse
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.usuarios (id, email, nombre, rol)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'nombre', NEW.email),
    COALESCE(NEW.raw_user_meta_data->>'rol', 'cliente')
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Función para generar número de pedido
CREATE OR REPLACE FUNCTION generate_order_number()
RETURNS TEXT AS $$
DECLARE
  num TEXT;
BEGIN
  num := 'TG-' || TO_CHAR(NOW(), 'YYYYMMDD') || '-' || LPAD(FLOOR(RANDOM() * 9999 + 1)::TEXT, 4, '0');
  RETURN num;
END;
$$ LANGUAGE plpgsql;

-- ============================================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================================

ALTER TABLE usuarios ENABLE ROW LEVEL SECURITY;
ALTER TABLE productos ENABLE ROW LEVEL SECURITY;
ALTER TABLE categorias ENABLE ROW LEVEL SECURITY;
ALTER TABLE banners ENABLE ROW LEVEL SECURITY;
ALTER TABLE configuraciones ENABLE ROW LEVEL SECURITY;
ALTER TABLE pedidos ENABLE ROW LEVEL SECURITY;
ALTER TABLE roles ENABLE ROW LEVEL SECURITY;

-- Función helper: verificar si el usuario actual es admin
CREATE OR REPLACE FUNCTION is_admin()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM usuarios
    WHERE id = auth.uid() AND rol = 'admin' AND activo = TRUE
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ROLES: solo lectura pública
CREATE POLICY "roles_public_read" ON roles FOR SELECT USING (TRUE);

-- USUARIOS: admin ve todos, usuario solo se ve a sí mismo
CREATE POLICY "usuarios_self_read" ON usuarios FOR SELECT USING (id = auth.uid() OR is_admin());
CREATE POLICY "usuarios_self_update" ON usuarios FOR UPDATE USING (id = auth.uid() OR is_admin());
CREATE POLICY "usuarios_admin_insert" ON usuarios FOR INSERT WITH CHECK (is_admin());
CREATE POLICY "usuarios_admin_delete" ON usuarios FOR DELETE USING (is_admin());

-- PRODUCTOS: todos pueden leer activos; admin puede todo
CREATE POLICY "productos_public_read" ON productos FOR SELECT USING (activo = TRUE OR is_admin());
CREATE POLICY "productos_admin_insert" ON productos FOR INSERT WITH CHECK (is_admin());
CREATE POLICY "productos_admin_update" ON productos FOR UPDATE USING (is_admin());
CREATE POLICY "productos_admin_delete" ON productos FOR DELETE USING (is_admin());

-- CATEGORIAS: todos pueden leer activas; admin puede todo
CREATE POLICY "categorias_public_read" ON categorias FOR SELECT USING (activo = TRUE OR is_admin());
CREATE POLICY "categorias_admin_insert" ON categorias FOR INSERT WITH CHECK (is_admin());
CREATE POLICY "categorias_admin_update" ON categorias FOR UPDATE USING (is_admin());
CREATE POLICY "categorias_admin_delete" ON categorias FOR DELETE USING (is_admin());

-- BANNERS: todos pueden leer activos; admin puede todo
CREATE POLICY "banners_public_read" ON banners FOR SELECT USING (activo = TRUE OR is_admin());
CREATE POLICY "banners_admin_insert" ON banners FOR INSERT WITH CHECK (is_admin());
CREATE POLICY "banners_admin_update" ON banners FOR UPDATE USING (is_admin());
CREATE POLICY "banners_admin_delete" ON banners FOR DELETE USING (is_admin());

-- CONFIGURACIONES: todos pueden leer; solo admin puede escribir
CREATE POLICY "config_public_read" ON configuraciones FOR SELECT USING (TRUE);
CREATE POLICY "config_admin_update" ON configuraciones FOR UPDATE USING (is_admin());
CREATE POLICY "config_admin_insert" ON configuraciones FOR INSERT WITH CHECK (is_admin());

-- PEDIDOS: solo admin ve todos los pedidos; inserción pública (para enviar pedidos)
CREATE POLICY "pedidos_admin_read" ON pedidos FOR SELECT USING (is_admin());
CREATE POLICY "pedidos_public_insert" ON pedidos FOR INSERT WITH CHECK (TRUE);
CREATE POLICY "pedidos_admin_update" ON pedidos FOR UPDATE USING (is_admin());

-- ============================================================
-- STORAGE BUCKETS (ejecutar desde Supabase Dashboard)
-- ============================================================
-- INSERT INTO storage.buckets (id, name, public) VALUES ('productos', 'productos', TRUE);
-- INSERT INTO storage.buckets (id, name, public) VALUES ('banners', 'banners', TRUE);
-- INSERT INTO storage.buckets (id, name, public) VALUES ('config', 'config', TRUE);

-- Storage RLS para productos
-- CREATE POLICY "productos_storage_public" ON storage.objects FOR SELECT USING (bucket_id = 'productos');
-- CREATE POLICY "productos_storage_admin" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'productos' AND is_admin());
-- CREATE POLICY "productos_storage_admin_del" ON storage.objects FOR DELETE USING (bucket_id = 'productos' AND is_admin());
