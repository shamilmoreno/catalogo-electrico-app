// Migra todos los archivos guardados en PostgreSQL (tabla archivos_subidos BYTEA)
// hacia almacenamiento de objetos externo (Supabase Storage, AWS S3 o Cloudflare R2).
// Uso:
//   node src/scripts/migrateUploadsToStorage.js --dry-run
//   node src/scripts/migrateUploadsToStorage.js
//   node src/scripts/migrateUploadsToStorage.js --delete-from-db
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '..', '.env') });
const { pool } = require('../config/db');
const {
  getStorageProvider,
  isExternalStorageConfigured,
  uploadObject,
} = require('../utils/storage');

async function main() {
  const args = new Set(process.argv.slice(2));
  const dryRun = args.has('--dry-run');
  const deleteFromDb = args.has('--delete-from-db');

  if (!isExternalStorageConfigured()) {
    console.error(
      'ERROR: No hay almacenamiento externo configurado.\n' +
        'Configura STORAGE_PROVIDER=supabase (SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, SUPABASE_BUCKET)\n' +
        'o STORAGE_PROVIDER=r2/s3 (S3_ENDPOINT, S3_BUCKET, S3_ACCESS_KEY_ID, S3_SECRET_ACCESS_KEY, S3_PUBLIC_URL).'
    );
    process.exit(1);
  }

  const provider = getStorageProvider();
  console.log(`Proveedor destino: ${provider} | dryRun=${dryRun} | deleteFromDb=${deleteFromDb}`);

  const filesRes = await pool.query(
    'SELECT filename, mime_type, contenido, tamano_bytes FROM archivos_subidos ORDER BY filename ASC'
  );
  console.log(`Archivos encontrados en archivos_subidos: ${filesRes.rowCount}`);

  let migrated = 0;
  let updatedRefs = 0;
  let failed = 0;

  for (const row of filesRes.rows) {
    const { filename, mime_type, contenido, tamano_bytes } = row;
    try {
      if (dryRun) {
        console.log(`[DRY-RUN] Migraría ${filename} (${tamano_bytes} bytes, ${mime_type})`);
        migrated++;
        continue;
      }

      const publicUrl = await uploadObject({
        filename,
        buffer: contenido,
        mimeType: mime_type || 'application/octet-stream',
      });

      const pattern = `%/uploads/${filename}`;
      const updRes = await pool.query(
        `UPDATE materiales
         SET
           imagen_url = CASE WHEN imagen_url LIKE $1 THEN $2 ELSE imagen_url END,
           dibujo_tecnico_url = CASE WHEN dibujo_tecnico_url LIKE $1 THEN $2 ELSE dibujo_tecnico_url END,
           datasheet_url = CASE WHEN datasheet_url LIKE $1 THEN $2 ELSE datasheet_url END,
           updated_at = CURRENT_TIMESTAMP
         WHERE imagen_url LIKE $1 OR dibujo_tecnico_url LIKE $1 OR datasheet_url LIKE $1`,
        [pattern, publicUrl]
      );
      updatedRefs += updRes.rowCount;

      if (deleteFromDb) {
        await pool.query('DELETE FROM archivos_subidos WHERE filename = $1', [filename]);
      }

      migrated++;
      console.log(`[OK] ${filename} -> ${publicUrl} (${updRes.rowCount} material(es) actualizados)`);
    } catch (err) {
      failed++;
      console.error(`[ERROR] ${filename}:`, err.message);
    }
  }

  console.log(
    `\nResumen: ${migrated} migrados, ${updatedRefs} filas de materiales actualizadas, ${failed} errores.`
  );
  await pool.end();
  process.exit(failed > 0 ? 1 : 0);
}

main().catch(async (err) => {
  console.error('Error fatal en migración de almacenamiento:', err.message);
  await pool.end().catch(() => {});
  process.exit(1);
});
