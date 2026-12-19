const express = require('express');
const { pool } = require('../config/db');
const { requirePerm } = require('../middleware/auth');

const router = express.Router();

// GET /api/audit - Consultar historial de auditoría (solo usuarios con permiso puede_usuarios / ADMIN)
router.get('/', requirePerm('puede_usuarios'), async (req, res) => {
  try {
    const limitRaw = parseInt(req.query.limit || '150', 10);
    const limit = Number.isFinite(limitRaw) ? Math.min(Math.max(limitRaw, 1), 500) : 150;
    const entidad = (req.query.entidad || '').trim().toUpperCase();
    const q = (req.query.q || '').trim();

    const params = [];
    const conditions = [];

    if (entidad && entidad !== 'ALL') {
      params.push(entidad);
      conditions.push(`UPPER(entidad) = $${params.length}`);
    }

    if (q) {
      params.push(`%${q}%`);
      conditions.push(
        `(username ILIKE $${params.length} OR accion ILIKE $${params.length} OR detalle ILIKE $${params.length} OR COALESCE(entidad_id, '') ILIKE $${params.length})`
      );
    }

    const whereSql = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    params.push(limit);

    const result = await pool.query(
      `SELECT id, usuario_id, username, accion, entidad, entidad_id, detalle, ip_address, created_at
       FROM audit_logs
       ${whereSql}
       ORDER BY created_at DESC
       LIMIT $${params.length}`,
      params
    );

    res.json(result.rows);
  } catch (error) {
    console.error('Error al consultar audit_logs:', error.message);
    res.status(500).json({
      error: 'No se pudo consultar el registro de auditoría.',
      details: error.message,
    });
  }
});

module.exports = router;
