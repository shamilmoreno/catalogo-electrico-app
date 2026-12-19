const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const { Client } = require('pg');
const { pool, dbConfig } = require('../config/db');
const { uploadsDir, getMimeTypeFromFilename } = require('../utils/uploads');

// Identificador único de esta carga inicial. Una vez registrado en `seed_history`,
// ningún reinicio o redeploy volverá a borrar materiales, familias, requisiciones ni archivos.
const CATALOG_SEED_KEY = 'catalog_multilang_v2_1291';

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return `scrypt:${salt}:${derived}`;
}

function verifyPassword(password, storedHash) {
  if (!storedHash || typeof storedHash !== 'string') return false;
  if (storedHash.startsWith('scrypt:')) {
    const parts = storedHash.split(':');
    if (parts.length !== 3) return false;
    const [, salt, keyHex] = parts;
    const derived = crypto.scryptSync(String(password), salt, 64);
    const keyBuf = Buffer.from(keyHex, 'hex');
    if (derived.length !== keyBuf.length) return false;
    return crypto.timingSafeEqual(derived, keyBuf);
  }
  const legacyHash = crypto.createHash('sha256').update(String(password)).digest('hex');
  const a = Buffer.from(legacyHash, 'utf8');
  const b = Buffer.from(storedHash, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

async function ensureDatabaseExists() {
  if (dbConfig.isCloudDb || process.env.DATABASE_URL) {
    return;
  }

  const adminClient = new Client({
    host: dbConfig.host,
    port: dbConfig.port,
    user: dbConfig.user,
    password: dbConfig.password,
    database: 'postgres',
  });

  try {
    await adminClient.connect();
    const res = await adminClient.query(
      'SELECT 1 FROM pg_database WHERE datname = $1',
      [dbConfig.database]
    );
    if (res.rowCount === 0) {
      console.log(`Creando base de datos PostgreSQL "${dbConfig.database}"...`);
      await adminClient.query(`CREATE DATABASE "${dbConfig.database}"`);
      console.log(`Base de datos "${dbConfig.database}" creada exitosamente.`);
    }
  } catch (err) {
    console.warn(
      `Aviso al verificar existencia de BD local (${dbConfig.database}):`,
      err.message || err.code || String(err)
    );
  } finally {
    await adminClient.end().catch(() => {});
  }
}

const DEFAULT_FAMILIAS = [
  { nombre: 'AISLADORES / Insulators', codigo: 'FAM-AIS', descripcion: 'Aisladores de porcelana, poliméricos y espigas para líneas aéreas y subestaciones de MT/AT.', proveedor_sugerido: 'Distribuidor Autorizado de Materiales Eléctricos', color_badge: 'amber' },
  { nombre: 'BARRAS Y PLETINAS / Busbars and Flat Bars', codigo: 'FAM-BAR', descripcion: 'Barras, pletinas de cobre, varillas de puesta a tierra y barras para anclas.', proveedor_sugerido: 'Distribuidor Autorizado de Materiales Eléctricos', color_badge: 'orange' },
  { nombre: 'CINTAS / Tapes', codigo: 'FAM-CIN', descripcion: 'Cintas aislantes eléctricas, autofundentes, semiconductoras y de señalización.', proveedor_sugerido: 'Distribuidor Autorizado de Materiales Eléctricos', color_badge: 'stone' },
  { nombre: 'CONECTORES / Connectors & Lugs', codigo: 'FAM-CON', descripcion: 'Conectores, terminales, grapas y empalmes para conductores de cobre y aluminio.', proveedor_sugerido: 'Distribuidor Autorizado de Materiales Eléctricos', color_badge: 'emerald' },
  { nombre: 'CONTACTORES / Contactors', codigo: 'FAM-CTC', descripcion: 'Contactores electromagnéticos para control, maniobra y potencia industrial.', proveedor_sugerido: 'Distribuidor Autorizado de Materiales Eléctricos', color_badge: 'indigo' },
  { nombre: 'CORTACORRIENTES / Dropout Fuse Cutouts', codigo: 'FAM-COR', descripcion: 'Cortacorrientes / fusibles de expulsión para protección de redes de distribución.', proveedor_sugerido: 'Distribuidor Autorizado de Materiales Eléctricos', color_badge: 'rose' },
  { nombre: 'EQUIPOS / Equipment & Tools', codigo: 'FAM-EQU', descripcion: 'Equipos especializados de medición, maniobra y apoyo para redes eléctricas.', proveedor_sugerido: 'Distribuidor Autorizado de Materiales Eléctricos', color_badge: 'violet' },
  { nombre: 'FERRETERIA / Hardware & Fasteners', codigo: 'FAM-FER', descripcion: 'Tornillería, fijación y ferretería general de uso eléctrico.', proveedor_sugerido: 'Distribuidor Autorizado de Materiales Eléctricos', color_badge: 'slate' },
  { nombre: 'FUSIBLES / Fuses', codigo: 'FAM-FUS', descripcion: 'Fusibles limitadores, tipo K/T y elementos de protección contra sobrecorriente.', proveedor_sugerido: 'Distribuidor Autorizado de Materiales Eléctricos', color_badge: 'rose' },
  { nombre: 'HERRAJES / Poleline Hardware & Fittings', codigo: 'FAM-HER', descripcion: 'Abrazaderas, crucetas, pernos, retenidas y herrajes galvanizados para líneas aéreas.', proveedor_sugerido: 'Distribuidor Autorizado de Materiales Eléctricos', color_badge: 'blue' },
  { nombre: 'HERRAMIENTAS / Tools & Come-Along Clamps', codigo: 'FAM-HMT', descripcion: 'Herramientas de tendido, tensado, mordazas (come-along) y trabajo en línea.', proveedor_sugerido: 'Distribuidor Autorizado de Materiales Eléctricos', color_badge: 'cyan' },
  { nombre: 'INTERRUPTORES / Circuit Breakers & Switches', codigo: 'FAM-INT', descripcion: 'Interruptores termomagnéticos, breakers, switches y equipos de maniobra.', proveedor_sugerido: 'Distribuidor Autorizado de Materiales Eléctricos', color_badge: 'teal' },
  { nombre: 'LUMINARIAS / Luminaires & Streetlights', codigo: 'FAM-LUM', descripcion: 'Luminarias de alumbrado público, reflectores y accesorios de iluminación.', proveedor_sugerido: 'Distribuidor Autorizado de Materiales Eléctricos', color_badge: 'amber' },
  { nombre: 'PARARAYOS / Surge Arresters', codigo: 'FAM-PAR', descripcion: 'Pararrayos / descargadores de sobretensión para redes de distribución y subestaciones.', proveedor_sugerido: 'Distribuidor Autorizado de Materiales Eléctricos', color_badge: 'violet' },
  { nombre: 'POSTES / Poles', codigo: 'FAM-POS', descripcion: 'Postes tubulares, metálicos y estructuras de soporte para redes aéreas.', proveedor_sugerido: 'Distribuidor Autorizado de Materiales Eléctricos', color_badge: 'slate' },
  { nombre: 'PREMOLDEADOS / Pre-molded Cable Accessories', codigo: 'FAM-PRE', descripcion: 'Terminales, empalmes, codos y accesorios premoldeados para cables de media tensión.', proveedor_sugerido: 'Distribuidor Autorizado de Materiales Eléctricos', color_badge: 'sky' },
  { nombre: 'SECCIONADORES / Disconnect Switches', codigo: 'FAM-SEC', descripcion: 'Seccionadores monopolares/tripolares de maniobra bajo carga o en vacío.', proveedor_sugerido: 'Distribuidor Autorizado de Materiales Eléctricos', color_badge: 'cyan' },
];

async function clearLocalUploadsDirectory() {
  try {
    if (!fs.existsSync(uploadsDir)) return;
    const files = await fs.promises.readdir(uploadsDir);
    for (const file of files) {
      if (!file || file === '.gitkeep' || file.startsWith('.')) continue;
      const fullPath = path.join(uploadsDir, file);
      const stat = await fs.promises.stat(fullPath).catch(() => null);
      if (stat && stat.isFile()) {
        await fs.promises.unlink(fullPath).catch(() => {});
      }
    }
  } catch (err) {
    console.warn('Aviso al limpiar carpeta local uploads:', err.message);
  }
}

async function applyOneTimeCatalogV2Migration() {
  const alreadyApplied = await pool.query(
    'SELECT 1 FROM seed_history WHERE seed_key = $1',
    [CATALOG_SEED_KEY]
  );
  if (alreadyApplied.rowCount > 0) {
    const countResult = await pool.query('SELECT COUNT(*)::int AS total FROM materiales');
    console.log(
      `PostgreSQL listo (migración "${CATALOG_SEED_KEY}" ya aplicada): ${countResult.rows[0].total} materiales registrados.`
    );
    return;
  }

  console.log(`Aplicando carga inicial única "${CATALOG_SEED_KEY}" (ES-EN-CN)...`);
  const materialesPath = path.join(__dirname, '..', 'data', 'materiales.json');
  const rawData = fs.readFileSync(materialesPath, 'utf8');
  const items = JSON.parse(rawData);

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // 1. Limpiar requisiciones, materiales, familias y archivos subidos previos.
    //    IMPORTANTE: la tabla `usuarios` NO se toca para preservar cuentas y contraseñas.
    await client.query(
      'TRUNCATE TABLE requisicion_items, requisiciones, materiales, familias, archivos_subidos RESTART IDENTITY CASCADE'
    );

    // 2. Insertar las 17 nuevas familias bilingües
    for (const fam of DEFAULT_FAMILIAS) {
      await client.query(
        `INSERT INTO familias (nombre, codigo, descripcion, proveedor_sugerido, color_badge)
         VALUES ($1, $2, $3, $4, $5)
         ON CONFLICT (nombre) DO NOTHING`,
        [fam.nombre, fam.codigo, fam.descripcion, fam.proveedor_sugerido, fam.color_badge]
      );
    }

    // 3. Garantizar que cualquier familia presente en el JSON exista también en `familias`
    const knownFams = new Set(DEFAULT_FAMILIAS.map((f) => f.nombre));
    for (const item of items) {
      if (item.c && !knownFams.has(item.c)) {
        knownFams.add(item.c);
        const code = `FAM-${item.c.replace(/[^a-zA-Z0-9]/g, '').slice(0, 3).toUpperCase()}`;
        await client.query(
          `INSERT INTO familias (nombre, codigo, descripcion, proveedor_sugerido, color_badge)
           VALUES ($1, $2, $3, $4, 'sky')
           ON CONFLICT (nombre) DO NOTHING`,
          [
            item.c,
            code,
            'Familia técnica de materiales eléctricos (ES/EN/CN).',
            'Distribuidor Autorizado de Materiales Eléctricos',
          ]
        );
      }
    }

    // 4. Insertar los nuevos materiales multilenguaje (ES-EN-CN)
    const insertText = `
      INSERT INTO materiales
        (codigo_sap, codigo_interno, titulo, categoria, descripcion, especificaciones,
         titulo_en, descripcion_en, titulo_cn, descripcion_cn,
         unidad_medida, unidad_medida_cn, imagen_url, dibujo_tecnico_url, datasheet_url, en_stock)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, NULL, NULL, TRUE)
    `;

    for (const item of items) {
      await client.query(insertText, [
        item.codigo_sap || null,
        item.codigo_interno || null,
        item.t,
        item.c,
        item.d || item.t,
        item.s || 'Especificaciones técnicas según ficha ES/EN/CN.',
        item.titulo_en || null,
        item.descripcion_en || null,
        item.titulo_cn || null,
        item.descripcion_cn || null,
        item.unidad_medida || null,
        item.unidad_medida_cn || null,
        item.imagen_url || null,
      ]);
    }

    // 5. Registrar la migración como completada para que no vuelva a ejecutarse
    await client.query(
      `INSERT INTO seed_history (seed_key, notes)
       VALUES ($1, $2)`,
      [
        CATALOG_SEED_KEY,
        `Reemplazo inicial único: ${items.length} materiales multilenguaje (ES-EN-CN) y ${knownFams.size} familias. Usuarios preservados.`,
      ]
    );

    await client.query('COMMIT');
    await clearLocalUploadsDirectory();
    console.log(
      `Carga inicial "${CATALOG_SEED_KEY}" completada: ${items.length} materiales y ${knownFams.size} familias insertados.`
    );
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

async function ensureMainUser() {
  const initialAdminPassword = process.env.ADMIN_INITIAL_PASSWORD || 'Shaq52..';
  const shamilHash = hashPassword(initialAdminPassword);
  const existing = await pool.query(
    'SELECT id FROM usuarios WHERE LOWER(username) = $1',
    ['shamilmoreno']
  );

  if (existing.rowCount === 0) {
    await pool.query(
      `INSERT INTO usuarios
        (username, email, password_hash, nombre_completo, cargo, rol,
         puede_crear, puede_editar, puede_eliminar, puede_computos, puede_exportar, puede_usuarios, activo)
       VALUES ($1, $2, $3, $4, $5, 'ADMIN', TRUE, TRUE, TRUE, TRUE, TRUE, TRUE, TRUE)`,
      ['shamilmoreno', 'shamil.moreno@weworkintegrados.com', shamilHash, 'Shamil Moreno', 'Coordinador Desarrollo']
    );
    console.log('Usuario principal "shamilmoreno" (Shamil Moreno) creado en PostgreSQL.');
  } else {
    await pool.query(
      `UPDATE usuarios
       SET
         nombre_completo = 'Shamil Moreno',
         email = COALESCE(email, 'shamil.moreno@weworkintegrados.com'),
         rol = 'ADMIN',
         puede_crear = TRUE,
         puede_editar = TRUE,
         puede_eliminar = TRUE,
         puede_computos = TRUE,
         puede_exportar = TRUE,
         puede_usuarios = TRUE,
         activo = TRUE
       WHERE LOWER(username) = 'shamilmoreno'`
    );
  }
}

async function syncLocalUploadsToDatabase() {
  try {
    if (!fs.existsSync(uploadsDir)) return;
    const files = await fs.promises.readdir(uploadsDir);
    const validFiles = files.filter((f) => f && f !== '.gitkeep' && !f.startsWith('.'));
    if (validFiles.length === 0) return;

    const existingRes = await pool.query('SELECT filename FROM archivos_subidos');
    const existingSet = new Set(existingRes.rows.map((r) => r.filename));

    let syncedCount = 0;
    for (const filename of validFiles) {
      if (existingSet.has(filename)) continue;
      const fullPath = path.join(uploadsDir, filename);
      const stat = await fs.promises.stat(fullPath).catch(() => null);
      if (!stat || !stat.isFile() || stat.size > 20 * 1024 * 1024) continue;

      const buffer = await fs.promises.readFile(fullPath);
      const mimeType = getMimeTypeFromFilename(filename);
      await pool.query(
        `INSERT INTO archivos_subidos (filename, mime_type, contenido, tamano_bytes)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (filename) DO NOTHING`,
        [filename, mimeType, buffer, buffer.length]
      );
      syncedCount++;
    }

    if (syncedCount > 0) {
      console.log(`Se respaldaron ${syncedCount} archivos locales de uploads en PostgreSQL (archivos_subidos).`);
    }
  } catch (err) {
    console.warn('Aviso al sincronizar uploads locales con PostgreSQL:', err.message);
  }
}

async function initDatabase() {
  await ensureDatabaseExists();

  const schemaPath = path.join(__dirname, 'schema.sql');
  const schemaSql = fs.readFileSync(schemaPath, 'utf8');
  await pool.query(schemaSql);

  await applyOneTimeCatalogV2Migration();
  await ensureMainUser();
  await syncLocalUploadsToDatabase();
}

if (require.main === module) {
  initDatabase()
    .then(() => {
      console.log('Inicialización de base de datos y usuario principal en PostgreSQL completada.');
      process.exit(0);
    })
    .catch((err) => {
      console.error('Error al inicializar la base de datos PostgreSQL:', err.message);
      process.exit(1);
    });
}

module.exports = { initDatabase, hashPassword, verifyPassword };
