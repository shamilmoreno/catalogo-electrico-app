const express = require('express');
const { pool } = require('../config/db');
const { requireAuth, requirePerm } = require('../middleware/auth');
const { logAudit } = require('../utils/audit');

const router = express.Router();

const VALID_ESTADOS = ['BORRADOR', 'ENVIADA', 'APROBADA', 'COMPRADA'];

function normalizeEstado(raw) {
  const up = String(raw || 'BORRADOR').trim().toUpperCase();
  return VALID_ESTADOS.includes(up) ? up : 'BORRADOR';
}

function parsePrice(val) {
  if (val === null || val === undefined || val === '') return null;
  const num = Number(val);
  return Number.isFinite(num) && num >= 0 ? num : null;
}

function mapItemRow(row, fallbackItem = {}) {
  const price =
    row.precio_unitario != null
      ? Number(row.precio_unitario)
      : row.material_precio_referencia != null
      ? Number(row.material_precio_referencia)
      : fallbackItem.precio_referencia != null
      ? Number(fallbackItem.precio_referencia)
      : null;

  return {
    id: row.id,
    material_id: row.material_id,
    codigo_interno: row.codigo_interno || row.material_codigo_interno || fallbackItem.codigo_interno || null,
    codigo_sap: row.codigo_sap || row.material_codigo_sap || fallbackItem.codigo_sap || null,
    title: row.titulo,
    titulo_en: row.titulo_en || row.material_titulo_en || fallbackItem.titulo_en || null,
    titulo_cn: row.titulo_cn || row.material_titulo_cn || fallbackItem.titulo_cn || null,
    category: row.categoria,
    unidad: row.unidad,
    unidad_medida_cn: row.unidad_medida_cn || row.material_unidad_medida_cn || fallbackItem.unidad_medida_cn || null,
    cantidad: Number(row.cantidad),
    precio_referencia: price,
    imagen_url: row.imagen_url || fallbackItem.imagen_url || null,
    nota_tecnica: row.nota_tecnica || '',
  };
}

// GET /api/requisiciones - Listar requisiciones guardadas con snapshot histórico, autor, estado e imagen
router.get('/', requireAuth, async (req, res) => {
  try {
    const reqResult = await pool.query(
      `SELECT r.*, u.nombre_completo AS autor_nombre
       FROM requisiciones r
       LEFT JOIN usuarios u ON u.id = r.usuario_id
       ORDER BY r.created_at DESC`
    );
    const itemsResult = await pool.query(
      `SELECT ri.*,
              m.precio_referencia AS material_precio_referencia,
              m.imagen_url,
              m.codigo_interno AS material_codigo_interno,
              m.codigo_sap AS material_codigo_sap,
              m.titulo_en AS material_titulo_en,
              m.titulo_cn AS material_titulo_cn,
              m.unidad_medida_cn AS material_unidad_medida_cn
       FROM requisicion_items ri
       LEFT JOIN materiales m ON m.id = ri.material_id
       ORDER BY ri.id ASC`
    );

    const itemsByReq = {};
    for (const item of itemsResult.rows) {
      if (!itemsByReq[item.requisicion_id]) {
        itemsByReq[item.requisicion_id] = [];
      }
      itemsByReq[item.requisicion_id].push(mapItemRow(item));
    }

    const data = reqResult.rows.map((r) => ({
      ...r,
      estado: normalizeEstado(r.estado),
      items: itemsByReq[r.id] || [],
    }));

    res.json(data);
  } catch (error) {
    console.error('Error al obtener requisiciones de PostgreSQL:', error.message);
    res.status(500).json({
      error: 'No se pudieron consultar las requisiciones en PostgreSQL.',
      details: error.message,
    });
  }
});

// POST /api/requisiciones - Guardar nueva requisición con snapshot histórico en PostgreSQL
router.post('/', requirePerm('puede_computos'), async (req, res) => {
  const {
    proyecto,
    solicitante = '',
    ubicacion = '',
    nivel_tension = '13.8 kV / BT',
    observaciones = '',
    estado = 'BORRADOR',
    items = [],
  } = req.body;

  if (!proyecto || !proyecto.trim()) {
    return res.status(400).json({
      error: 'El nombre del proyecto u obra es obligatorio.',
    });
  }
  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({
      error: 'La requisición debe contener al menos un material.',
    });
  }

  const cleanEstado = normalizeEstado(estado);
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const year = new Date().getFullYear();
    const maxRes = await client.query(
      `SELECT COALESCE(MAX(CAST(SUBSTRING(codigo FROM 'REQ-\\d{4}-(\\d+)$') AS INTEGER)), 0) AS max_num
       FROM requisiciones
       WHERE codigo LIKE $1`,
      [`REQ-${year}-%`]
    );
    const nextNum = (Number(maxRes.rows[0]?.max_num) || 0) + 1;
    const codigo = `REQ-${year}-${String(nextNum).padStart(3, '0')}`;

    const reqInsert = await client.query(
      `INSERT INTO requisiciones
         (codigo, proyecto, solicitante, ubicacion, nivel_tension, observaciones, estado, usuario_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING *`,
      [
        codigo,
        proyecto.trim(),
        solicitante.trim(),
        ubicacion.trim(),
        nivel_tension.trim(),
        observaciones.trim(),
        cleanEstado,
        req.user?.id || null,
      ]
    );

    const createdReq = reqInsert.rows[0];
    const insertedItems = [];

    for (const item of items) {
      const unitPrice = parsePrice(item.precio_referencia);
      const itemRes = await client.query(
        `INSERT INTO requisicion_items
           (requisicion_id, material_id, codigo_interno, codigo_sap, titulo, titulo_en, titulo_cn,
            categoria, unidad, unidad_medida_cn, cantidad, precio_unitario, nota_tecnica)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
         RETURNING *`,
        [
          createdReq.id,
          item.material_id || item.id || null,
          item.codigo_interno || null,
          item.codigo_sap || null,
          item.title || item.titulo,
          item.titulo_en || null,
          item.titulo_cn || null,
          item.category || item.categoria,
          item.unidad || 'PZA',
          item.unidad_medida_cn || null,
          Number(item.cantidad) || 1,
          unitPrice,
          (item.nota_tecnica || '').trim(),
        ]
      );
      insertedItems.push(mapItemRow(itemRes.rows[0], item));
    }

    await client.query('COMMIT');

    logAudit(req, {
      accion: 'CREAR_REQUISICION',
      entidad: 'REQUISICION',
      entidad_id: createdReq.codigo,
      detalle: `${createdReq.proyecto} (${insertedItems.length} ítems, ${cleanEstado})`,
    });
    res.status(201).json({
      message: `Requisición ${codigo} guardada exitosamente en PostgreSQL.`,
      requisicion: {
        ...createdReq,
        autor_nombre: req.user?.nombre_completo || null,
        items: insertedItems,
      },
    });
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Error al guardar requisición en PostgreSQL:', error.message);
    res.status(500).json({
      error: 'No se pudo guardar la requisición en PostgreSQL.',
      details: error.message,
    });
  } finally {
    client.release();
  }
});

// PUT /api/requisiciones/:id - Actualizar una requisición existente y su snapshot
router.put('/:id', requirePerm('puede_computos'), async (req, res) => {
  const { id } = req.params;
  const {
    proyecto,
    solicitante = '',
    ubicacion = '',
    nivel_tension = '13.8 kV / BT',
    observaciones = '',
    estado = 'BORRADOR',
    items = [],
  } = req.body;

  if (!proyecto || !proyecto.trim()) {
    return res.status(400).json({
      error: 'El nombre del proyecto u obra es obligatorio.',
    });
  }
  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({
      error: 'La requisición debe contener al menos un material.',
    });
  }

  const cleanEstado = normalizeEstado(estado);
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const reqUpdate = await client.query(
      `UPDATE requisiciones
       SET
         proyecto = $1,
         solicitante = $2,
         ubicacion = $3,
         nivel_tension = $4,
         observaciones = $5,
         estado = $6,
         updated_at = CURRENT_TIMESTAMP
       WHERE id = $7
       RETURNING *`,
      [
        proyecto.trim(),
        solicitante.trim(),
        ubicacion.trim(),
        nivel_tension.trim(),
        observaciones.trim(),
        cleanEstado,
        id,
      ]
    );

    if (reqUpdate.rowCount === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Requisición no encontrada.' });
    }

    const updatedReq = reqUpdate.rows[0];
    await client.query('DELETE FROM requisicion_items WHERE requisicion_id = $1', [id]);

    const insertedItems = [];
    for (const item of items) {
      const unitPrice = parsePrice(item.precio_referencia);
      const itemRes = await client.query(
        `INSERT INTO requisicion_items
           (requisicion_id, material_id, codigo_interno, codigo_sap, titulo, titulo_en, titulo_cn,
            categoria, unidad, unidad_medida_cn, cantidad, precio_unitario, nota_tecnica)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
         RETURNING *`,
        [
          updatedReq.id,
          item.material_id || item.id || null,
          item.codigo_interno || null,
          item.codigo_sap || null,
          item.title || item.titulo,
          item.titulo_en || null,
          item.titulo_cn || null,
          item.category || item.categoria,
          item.unidad || 'PZA',
          item.unidad_medida_cn || null,
          Number(item.cantidad) || 1,
          unitPrice,
          (item.nota_tecnica || '').trim(),
        ]
      );
      insertedItems.push(mapItemRow(itemRes.rows[0], item));
    }

    await client.query('COMMIT');

    logAudit(req, {
      accion: 'EDITAR_REQUISICION',
      entidad: 'REQUISICION',
      entidad_id: updatedReq.codigo,
      detalle: `${updatedReq.proyecto} (${insertedItems.length} ítems, ${cleanEstado})`,
    });
    res.json({
      message: `Requisición ${updatedReq.codigo} actualizada exitosamente en PostgreSQL.`,
      requisicion: {
        ...updatedReq,
        items: insertedItems,
      },
    });
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Error al actualizar requisición en PostgreSQL:', error.message);
    res.status(500).json({
      error: 'No se pudo actualizar la requisición en PostgreSQL.',
      details: error.message,
    });
  } finally {
    client.release();
  }
});

// PATCH /api/requisiciones/:id/estado - Cambiar estado de una requisición
router.patch('/:id/estado', requirePerm('puede_computos'), async (req, res) => {
  const { id } = req.params;
  const rawEstado = String(req.body?.estado || '').trim().toUpperCase();
  if (!VALID_ESTADOS.includes(rawEstado)) {
    return res.status(400).json({
      error: `Estado no válido. Valores permitidos: ${VALID_ESTADOS.join(', ')}.`,
    });
  }

  try {
    const result = await pool.query(
      `UPDATE requisiciones
       SET estado = $1, updated_at = CURRENT_TIMESTAMP
       WHERE id = $2
       RETURNING id, codigo, estado, updated_at`,
      [rawEstado, id]
    );
    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'Requisición no encontrada.' });
    }
    logAudit(req, {
      accion: 'CAMBIAR_ESTADO_REQUISICION',
      entidad: 'REQUISICION',
      entidad_id: result.rows[0].codigo,
      detalle: `Estado cambiado a ${rawEstado}`,
    });
    res.json({
      message: `Estado de ${result.rows[0].codigo} actualizado a ${rawEstado}.`,
      requisicion: result.rows[0],
    });
  } catch (error) {
    console.error('Error al actualizar estado de requisición:', error.message);
    res.status(500).json({ error: 'No se pudo actualizar el estado de la requisición.' });
  }
});

// DELETE /api/requisiciones/:id - Eliminar requisición
router.delete('/:id', requirePerm('puede_computos'), async (req, res) => {
  const { id } = req.params;
  try {
    const result = await pool.query(
      'DELETE FROM requisiciones WHERE id = $1 RETURNING id, codigo, proyecto',
      [id]
    );
    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'Requisición no encontrada.' });
    }
    logAudit(req, {
      accion: 'ELIMINAR_REQUISICION',
      entidad: 'REQUISICION',
      entidad_id: result.rows[0].codigo,
      detalle: result.rows[0].proyecto,
    });
    res.json({
      message: 'Requisición eliminada correctamente de PostgreSQL.',
      deleted: result.rows[0],
    });
  } catch (error) {
    console.error('Error al eliminar requisición:', error.message);
    res.status(500).json({
      error: 'No se pudo eliminar la requisición.',
      details: error.message,
    });
  }
});

module.exports = router;
