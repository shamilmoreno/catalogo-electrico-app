const { pool } = require('../config/db');

async function logAudit(
  req,
  { accion, entidad, entidad_id = null, detalle = '', usuario = null } = {}
) {
  try {
    const actor = usuario || req?.user || null;
    const ip =
      (req?.headers?.['x-forwarded-for'] || '').split(',')[0].trim() ||
      req?.ip ||
      null;

    await pool.query(
      `INSERT INTO audit_logs (usuario_id, username, accion, entidad, entidad_id, detalle, ip_address)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [
        actor?.id || null,
        actor?.username || '',
        String(accion || 'ACCION').slice(0, 60),
        String(entidad || 'SISTEMA').slice(0, 60),
        entidad_id != null ? String(entidad_id).slice(0, 80) : null,
        String(detalle || '').slice(0, 1000),
        ip ? String(ip).slice(0, 80) : null,
      ]
    );
  } catch (err) {
    console.warn('No se pudo registrar evento en audit_logs:', err.message);
  }
}

module.exports = { logAudit };
