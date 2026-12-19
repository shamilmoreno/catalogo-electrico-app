-- Esquema PostgreSQL para el Catálogo Técnico Multilenguaje de Materiales Eléctricos (ES-EN-CN)

CREATE TABLE IF NOT EXISTS materiales (
    id SERIAL PRIMARY KEY,
    codigo_sap VARCHAR(120) DEFAULT NULL,
    codigo_interno VARCHAR(80) DEFAULT NULL,
    titulo VARCHAR(500) NOT NULL,
    categoria VARCHAR(150) NOT NULL,
    descripcion TEXT NOT NULL,
    especificaciones TEXT NOT NULL,
    titulo_en VARCHAR(500) DEFAULT NULL,
    descripcion_en TEXT DEFAULT NULL,
    titulo_cn VARCHAR(500) DEFAULT NULL,
    descripcion_cn TEXT DEFAULT NULL,
    unidad_medida VARCHAR(40) DEFAULT NULL,
    unidad_medida_cn VARCHAR(40) DEFAULT NULL,
    imagen_url TEXT DEFAULT NULL,
    dibujo_tecnico_url TEXT DEFAULT NULL,
    datasheet_url TEXT DEFAULT NULL,
    norma_tecnica VARCHAR(150) DEFAULT NULL,
    nivel_tension VARCHAR(100) DEFAULT NULL,
    material_base VARCHAR(150) DEFAULT NULL,
    proveedor_nombre VARCHAR(200) DEFAULT NULL,
    proveedor_contacto VARCHAR(200) DEFAULT NULL,
    proveedor_url TEXT DEFAULT NULL,
    precio_referencia NUMERIC(12, 2) DEFAULT NULL,
    en_stock BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Asegurar columnas adicionales en tablas ya existentes
ALTER TABLE materiales ALTER COLUMN titulo TYPE VARCHAR(500);
ALTER TABLE materiales ADD COLUMN IF NOT EXISTS codigo_sap VARCHAR(120) DEFAULT NULL;
ALTER TABLE materiales ADD COLUMN IF NOT EXISTS codigo_interno VARCHAR(80) DEFAULT NULL;
ALTER TABLE materiales ADD COLUMN IF NOT EXISTS titulo_en VARCHAR(500) DEFAULT NULL;
ALTER TABLE materiales ADD COLUMN IF NOT EXISTS descripcion_en TEXT DEFAULT NULL;
ALTER TABLE materiales ADD COLUMN IF NOT EXISTS titulo_cn VARCHAR(500) DEFAULT NULL;
ALTER TABLE materiales ADD COLUMN IF NOT EXISTS descripcion_cn TEXT DEFAULT NULL;
ALTER TABLE materiales ADD COLUMN IF NOT EXISTS unidad_medida VARCHAR(40) DEFAULT NULL;
ALTER TABLE materiales ADD COLUMN IF NOT EXISTS unidad_medida_cn VARCHAR(40) DEFAULT NULL;
ALTER TABLE materiales ADD COLUMN IF NOT EXISTS dibujo_tecnico_url TEXT DEFAULT NULL;
ALTER TABLE materiales ADD COLUMN IF NOT EXISTS datasheet_url TEXT DEFAULT NULL;
ALTER TABLE materiales ADD COLUMN IF NOT EXISTS norma_tecnica VARCHAR(150) DEFAULT NULL;
ALTER TABLE materiales ADD COLUMN IF NOT EXISTS nivel_tension VARCHAR(100) DEFAULT NULL;
ALTER TABLE materiales ADD COLUMN IF NOT EXISTS material_base VARCHAR(150) DEFAULT NULL;
ALTER TABLE materiales ADD COLUMN IF NOT EXISTS proveedor_nombre VARCHAR(200) DEFAULT NULL;
ALTER TABLE materiales ADD COLUMN IF NOT EXISTS proveedor_contacto VARCHAR(200) DEFAULT NULL;
ALTER TABLE materiales ADD COLUMN IF NOT EXISTS proveedor_url TEXT DEFAULT NULL;
ALTER TABLE materiales ADD COLUMN IF NOT EXISTS precio_referencia NUMERIC(12, 2) DEFAULT NULL;

CREATE INDEX IF NOT EXISTS idx_materiales_categoria ON materiales(categoria);
CREATE INDEX IF NOT EXISTS idx_materiales_titulo ON materiales(titulo);
CREATE INDEX IF NOT EXISTS idx_materiales_codigo_interno ON materiales(codigo_interno);
CREATE INDEX IF NOT EXISTS idx_materiales_codigo_sap ON materiales(codigo_sap);

-- Control de migraciones / seeds únicos (evita que los datos se borren en futuros reinicios)
CREATE TABLE IF NOT EXISTS seed_history (
    seed_key VARCHAR(120) PRIMARY KEY,
    applied_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    notes TEXT DEFAULT ''
);

-- Tablas para el Módulo de Cómputos Métricos / Requisición de Materiales
CREATE TABLE IF NOT EXISTS requisiciones (
    id SERIAL PRIMARY KEY,
    codigo VARCHAR(50) NOT NULL,
    proyecto VARCHAR(255) NOT NULL,
    solicitante VARCHAR(150) DEFAULT '',
    ubicacion VARCHAR(200) DEFAULT '',
    nivel_tension VARCHAR(50) DEFAULT '13.8 kV / BT',
    observaciones TEXT DEFAULT '',
    estado VARCHAR(30) NOT NULL DEFAULT 'BORRADOR',
    usuario_id INTEGER REFERENCES usuarios(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

ALTER TABLE requisiciones ADD COLUMN IF NOT EXISTS estado VARCHAR(30) NOT NULL DEFAULT 'BORRADOR';
ALTER TABLE requisiciones ADD COLUMN IF NOT EXISTS usuario_id INTEGER REFERENCES usuarios(id) ON DELETE SET NULL;
ALTER TABLE requisiciones ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP;

CREATE TABLE IF NOT EXISTS requisicion_items (
    id SERIAL PRIMARY KEY,
    requisicion_id INTEGER NOT NULL REFERENCES requisiciones(id) ON DELETE CASCADE,
    material_id INTEGER REFERENCES materiales(id) ON DELETE SET NULL,
    codigo_interno VARCHAR(80) DEFAULT NULL,
    codigo_sap VARCHAR(120) DEFAULT NULL,
    titulo VARCHAR(500) NOT NULL,
    titulo_en VARCHAR(500) DEFAULT NULL,
    titulo_cn VARCHAR(500) DEFAULT NULL,
    categoria VARCHAR(150) NOT NULL,
    unidad VARCHAR(30) NOT NULL DEFAULT 'PZA',
    unidad_medida_cn VARCHAR(40) DEFAULT NULL,
    cantidad NUMERIC(12, 2) NOT NULL DEFAULT 1,
    precio_unitario NUMERIC(12, 2) DEFAULT NULL,
    nota_tecnica VARCHAR(255) DEFAULT ''
);

ALTER TABLE requisicion_items ALTER COLUMN titulo TYPE VARCHAR(500);
ALTER TABLE requisicion_items ADD COLUMN IF NOT EXISTS codigo_interno VARCHAR(80) DEFAULT NULL;
ALTER TABLE requisicion_items ADD COLUMN IF NOT EXISTS codigo_sap VARCHAR(120) DEFAULT NULL;
ALTER TABLE requisicion_items ADD COLUMN IF NOT EXISTS titulo_en VARCHAR(500) DEFAULT NULL;
ALTER TABLE requisicion_items ADD COLUMN IF NOT EXISTS titulo_cn VARCHAR(500) DEFAULT NULL;
ALTER TABLE requisicion_items ADD COLUMN IF NOT EXISTS unidad_medida_cn VARCHAR(40) DEFAULT NULL;
ALTER TABLE requisicion_items ADD COLUMN IF NOT EXISTS precio_unitario NUMERIC(12, 2) DEFAULT NULL;
CREATE INDEX IF NOT EXISTS idx_req_items_requisicion_id ON requisicion_items(requisicion_id);

-- Tabla de Familias de Materiales con soporte CRUD
CREATE TABLE IF NOT EXISTS familias (
    id SERIAL PRIMARY KEY,
    nombre VARCHAR(150) NOT NULL UNIQUE,
    codigo VARCHAR(40) DEFAULT '',
    descripcion TEXT DEFAULT '',
    proveedor_sugerido VARCHAR(200) DEFAULT '',
    color_badge VARCHAR(40) DEFAULT 'sky',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Tabla de Usuarios con Roles, Permisos Granulares (RBAC) y Recuperación de Contraseña
CREATE TABLE IF NOT EXISTS usuarios (
    id SERIAL PRIMARY KEY,
    username VARCHAR(80) NOT NULL UNIQUE,
    email VARCHAR(180) DEFAULT NULL,
    password_hash VARCHAR(255) NOT NULL,
    nombre_completo VARCHAR(150) NOT NULL,
    cargo VARCHAR(120) DEFAULT '',
    rol VARCHAR(40) NOT NULL DEFAULT 'VISOR',
    puede_crear BOOLEAN DEFAULT FALSE,
    puede_editar BOOLEAN DEFAULT FALSE,
    puede_eliminar BOOLEAN DEFAULT FALSE,
    puede_computos BOOLEAN DEFAULT FALSE,
    puede_exportar BOOLEAN DEFAULT FALSE,
    puede_usuarios BOOLEAN DEFAULT FALSE,
    reset_code VARCHAR(20) DEFAULT NULL,
    reset_expires TIMESTAMP WITH TIME ZONE DEFAULT NULL,
    activo BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS email VARCHAR(180) DEFAULT NULL;
ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS reset_code VARCHAR(20) DEFAULT NULL;
ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS reset_expires TIMESTAMP WITH TIME ZONE DEFAULT NULL;

-- Tabla de almacenamiento persistente de archivos (imágenes, dibujos técnicos y datasheets PDF) en PostgreSQL
CREATE TABLE IF NOT EXISTS archivos_subidos (
    filename VARCHAR(255) PRIMARY KEY,
    mime_type VARCHAR(120) NOT NULL DEFAULT 'application/octet-stream',
    contenido BYTEA NOT NULL,
    tamano_bytes INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Registro de auditoría de acciones relevantes (creación, edición, eliminación, login, cargas masivas)
CREATE TABLE IF NOT EXISTS audit_logs (
    id SERIAL PRIMARY KEY,
    usuario_id INTEGER REFERENCES usuarios(id) ON DELETE SET NULL,
    username VARCHAR(80) DEFAULT '',
    accion VARCHAR(60) NOT NULL,
    entidad VARCHAR(60) NOT NULL,
    entidad_id VARCHAR(80) DEFAULT NULL,
    detalle TEXT DEFAULT '',
    ip_address VARCHAR(80) DEFAULT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON audit_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_entidad ON audit_logs(entidad);
