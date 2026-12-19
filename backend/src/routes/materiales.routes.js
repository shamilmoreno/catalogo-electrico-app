const path = require('path');
const fs = require('fs');
const express = require('express');
const { pool } = require('../config/db');
const { requirePerm } = require('../middleware/auth');
const {
  uploadPdf,
  uploadDrawing,
  persistUploadedFile,
  removeOldUploadFile,
} = require('../utils/uploads');
const { logAudit } = require('../utils/audit');

const router = express.Router();

// GET /api/materiales - Obtener todos los materiales
router.get('/', async (req, res) => {
  try {
    const query = `
      SELECT
        id,
        codigo_sap,
        codigo_interno,
        titulo,
        categoria,
        descripcion,
        especificaciones,
        titulo_en,
        descripcion_en,
        titulo_cn,
        descripcion_cn,
        unidad_medida,
        unidad_medida_cn,
        imagen_url,
        dibujo_tecnico_url,
        datasheet_url,
        norma_tecnica,
        nivel_tension,
        material_base,
        proveedor_nombre,
        proveedor_contacto,
        proveedor_url,
        precio_referencia,
        en_stock,
        created_at,
        updated_at
      FROM materiales
      ORDER BY id ASC
    `;
    const result = await pool.query(query);
    res.json(result.rows);
  } catch (error) {
    console.error('Error al consultar materiales en PostgreSQL:', error.message);
    res.status(500).json({
      error: 'Error al consultar la base de datos PostgreSQL.',
      details: error.message,
    });
  }
});

// POST /api/materiales/bulk-media - Carga masiva de fotos o dibujos técnicos emparejando por Código Interno, SAP o ID
router.post('/bulk-media', requirePerm('puede_editar'), (req, res) => {
  uploadDrawing.array('archivos', 200)(req, res, async (err) => {
    if (err) {
      return res.status(400).json({
        error: err.message || 'Error al procesar los archivos subidos.',
      });
    }
    const files = Array.isArray(req.files) ? req.files : [];
    if (files.length === 0) {
      return res.status(400).json({
        error: 'No se seleccionaron archivos para la carga masiva.',
      });
    }

    const tipo = String(req.body?.tipo || 'imagen').trim().toLowerCase() === 'dibujo'
      ? 'dibujo'
      : 'imagen';
    const dryRun = String(req.body?.dryRun || '').toLowerCase() === 'true';
    const columnName = tipo === 'dibujo' ? 'dibujo_tecnico_url' : 'imagen_url';
    const proto =
      (req.headers['x-forwarded-proto'] || '').split(',')[0].trim() || req.protocol;

    const cleanupTempFile = async (filePath) => {
      if (!filePath) return;
      await fs.promises.unlink(filePath).catch(() => {});
    };

    try {
      const matRes = await pool.query(
        'SELECT id, titulo, codigo_interno, codigo_sap, imagen_url, dibujo_tecnico_url FROM materiales'
      );

      const byCodeExact = new Map();
      const byCodeCompact = new Map();
      const bySapToken = new Map();
      const byId = new Map();

      for (const m of matRes.rows) {
        byId.set(String(m.id), m);
        if (m.codigo_interno) {
          const exact = m.codigo_interno.trim().toLowerCase();
          byCodeExact.set(exact, m);
          byCodeCompact.set(exact.replace(/[^a-z0-9]/g, ''), m);
        }
        if (m.codigo_sap) {
          const tokens = m.codigo_sap
            .split(/[/,;|\s]+/)
            .map((t) => t.trim().toLowerCase())
            .filter(Boolean);
          for (const tok of tokens) {
            if (!bySapToken.has(tok)) bySapToken.set(tok, m);
          }
        }
      }

      const findMatch = (originalName) => {
        const stem = path
          .basename(originalName || '', path.extname(originalName || ''))
          .trim()
          .toLowerCase();
        if (!stem) return { material: null, matchedBy: null };

        if (byCodeExact.has(stem)) {
          return { material: byCodeExact.get(stem), matchedBy: 'codigo_interno' };
        }
        const compact = stem.replace(/[^a-z0-9]/g, '');
        if (compact && byCodeCompact.has(compact)) {
          return { material: byCodeCompact.get(compact), matchedBy: 'codigo_interno' };
        }
        // Permitir sufijos descriptivos como "001-AIS-001_frente.png"
        const firstToken = stem.split(/[\s_]+/)[0];
        if (firstToken && byCodeExact.has(firstToken)) {
          return { material: byCodeExact.get(firstToken), matchedBy: 'codigo_interno' };
        }
        if (bySapToken.has(stem)) {
          return { material: bySapToken.get(stem), matchedBy: 'codigo_sap' };
        }
        if (firstToken && bySapToken.has(firstToken)) {
          return { material: bySapToken.get(firstToken), matchedBy: 'codigo_sap' };
        }
        if (/^\d+$/.test(stem) && byId.has(String(Number(stem)))) {
          return { material: byId.get(String(Number(stem))), matchedBy: 'id' };
        }
        return { material: null, matchedBy: null };
      };

      const matched = [];
      const unmatched = [];
      let updatedCount = 0;

      for (const file of files) {
        const isPdf =
          file.mimetype === 'application/pdf' ||
          file.originalname.toLowerCase().endsWith('.pdf');
        if (tipo === 'imagen' && isPdf) {
          unmatched.push({
            filename: file.originalname,
            reason: 'Solo se permiten imágenes para fotografía (PDF es válido en Dibujo Técnico).',
          });
          await cleanupTempFile(file.path);
          continue;
        }

        const { material, matchedBy } = findMatch(file.originalname);
        if (!material) {
          unmatched.push({
            filename: file.originalname,
            reason: 'Sin coincidencia por Código Interno, SAP o ID.',
          });
          await cleanupTempFile(file.path);
          continue;
        }

        if (dryRun) {
          matched.push({
            filename: file.originalname,
            material_id: material.id,
            codigo_interno: material.codigo_interno,
            titulo: material.titulo,
            matchedBy,
            replacesExisting: Boolean(material[columnName]),
          });
          await cleanupTempFile(file.path);
          continue;
        }

        const fileUrl = await persistUploadedFile({
          filename: file.filename,
          mimeType: file.mimetype,
          filePath: file.path,
          protoHost: `${proto}://${req.get('host')}`,
        });

        const oldUrl = material[columnName];
        await pool.query(
          `UPDATE materiales SET ${columnName} = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2`,
          [fileUrl, material.id]
        );
        if (oldUrl && oldUrl !== fileUrl) {
          await removeOldUploadFile(oldUrl, material.id);
        }
        material[columnName] = fileUrl;
        updatedCount += 1;

        matched.push({
          filename: file.originalname,
          material_id: material.id,
          codigo_interno: material.codigo_interno,
          titulo: material.titulo,
          matchedBy,
          url: fileUrl,
          replacesExisting: Boolean(oldUrl),
        });
      }

      if (!dryRun && updatedCount > 0) {
        logAudit(req, {
          accion: tipo === 'dibujo' ? 'CARGA_MASIVA_PLANOS' : 'CARGA_MASIVA_IMAGENES',
          entidad: 'MATERIAL',
          detalle: `${updatedCount} ${tipo === 'dibujo' ? 'planos' : 'imágenes'} vinculados (${unmatched.length} sin coincidencia)`,
        });
      }

      return res.status(dryRun ? 200 : 201).json({
        dryRun,
        tipo,
        totalReceived: files.length,
        updatedCount,
        matched,
        unmatched,
      });
    } catch (bulkErr) {
      for (const file of files) {
        await cleanupTempFile(file.path);
      }
      console.error('Error en carga masiva de archivos:', bulkErr.message);
      return res.status(500).json({
        error: 'No se pudo completar la carga masiva de archivos.',
        details: bulkErr.message,
      });
    }
  });
});

// POST /api/materiales - Crear nuevo material
router.post('/', requirePerm('puede_crear'), async (req, res) => {
  const {
    codigo_sap,
    codigo_interno,
    titulo,
    categoria,
    descripcion,
    especificaciones,
    titulo_en,
    descripcion_en,
    titulo_cn,
    descripcion_cn,
    unidad_medida,
    unidad_medida_cn,
    imagen_url,
    dibujo_tecnico_url,
    datasheet_url,
    norma_tecnica,
    nivel_tension,
    material_base,
    proveedor_nombre,
    proveedor_contacto,
    proveedor_url,
    precio_referencia,
    en_stock = true,
  } = req.body;

  if (!titulo || !titulo.trim() || !categoria || !categoria.trim()) {
    return res.status(400).json({
      error: 'Los campos "titulo" y "categoria" son obligatorios.',
    });
  }

  try {
    const cleanSap = codigo_sap && codigo_sap.trim() !== '' ? codigo_sap.trim() : null;
    const cleanCodigo =
      codigo_interno && codigo_interno.trim() !== '' ? codigo_interno.trim() : null;
    const cleanTitleEn = titulo_en && titulo_en.trim() !== '' ? titulo_en.trim() : null;
    const cleanDescEn =
      descripcion_en && descripcion_en.trim() !== '' ? descripcion_en.trim() : null;
    const cleanTitleCn = titulo_cn && titulo_cn.trim() !== '' ? titulo_cn.trim() : null;
    const cleanDescCn =
      descripcion_cn && descripcion_cn.trim() !== '' ? descripcion_cn.trim() : null;
    const cleanUnidad =
      unidad_medida && unidad_medida.trim() !== '' ? unidad_medida.trim() : null;
    const cleanUnidadCn =
      unidad_medida_cn && unidad_medida_cn.trim() !== '' ? unidad_medida_cn.trim() : null;
    const cleanImg = imagen_url && imagen_url.trim() !== '' ? imagen_url.trim() : null;
    const cleanDrawing =
      dibujo_tecnico_url && dibujo_tecnico_url.trim() !== ''
        ? dibujo_tecnico_url.trim()
        : null;
    const cleanPdf = datasheet_url && datasheet_url.trim() !== '' ? datasheet_url.trim() : null;
    const cleanProvUrl = proveedor_url && proveedor_url.trim() !== '' ? proveedor_url.trim() : null;
    const cleanPrecio =
      precio_referencia !== undefined && precio_referencia !== '' && precio_referencia !== null
        ? Number(precio_referencia)
        : null;
    const cleanDesc =
      descripcion && descripcion.trim() !== ''
        ? descripcion.trim()
        : 'Material o componente eléctrico especializado para instalaciones de infraestructura y redes.';
    const cleanSpecs =
      especificaciones && especificaciones.trim() !== ''
        ? especificaciones.trim()
        : [
            cleanCodigo ? `Código: ${cleanCodigo}` : null,
            cleanSap ? `SAP: ${cleanSap}` : null,
            cleanUnidad || cleanUnidadCn
              ? `Unidad: ${[cleanUnidad, cleanUnidadCn].filter(Boolean).join(' / ')}`
              : null,
          ]
            .filter(Boolean)
            .join(' | ') || 'Especificaciones técnicas según ficha ES/EN/CN.';

    const result = await pool.query(
      `INSERT INTO materiales
         (codigo_sap, codigo_interno, titulo, categoria, descripcion, especificaciones,
          titulo_en, descripcion_en, titulo_cn, descripcion_cn, unidad_medida, unidad_medida_cn,
          imagen_url, dibujo_tecnico_url, datasheet_url, norma_tecnica, nivel_tension, material_base,
          proveedor_nombre, proveedor_contacto, proveedor_url, precio_referencia, en_stock)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22, $23)
       RETURNING
         id,
         codigo_sap,
         codigo_interno,
         titulo,
         categoria,
         descripcion,
         especificaciones,
         titulo_en,
         descripcion_en,
         titulo_cn,
         descripcion_cn,
         unidad_medida,
         unidad_medida_cn,
         imagen_url,
         dibujo_tecnico_url,
         datasheet_url,
         norma_tecnica,
         nivel_tension,
         material_base,
         proveedor_nombre,
         proveedor_contacto,
         proveedor_url,
         precio_referencia,
         en_stock,
         created_at,
         updated_at`,
      [
        cleanSap,
        cleanCodigo,
        titulo.trim().toUpperCase(),
        categoria.trim(),
        cleanDesc,
        cleanSpecs,
        cleanTitleEn,
        cleanDescEn,
        cleanTitleCn,
        cleanDescCn,
        cleanUnidad,
        cleanUnidadCn,
        cleanImg,
        cleanDrawing,
        cleanPdf,
        norma_tecnica || null,
        nivel_tension || null,
        material_base || null,
        proveedor_nombre ? proveedor_nombre.trim() : null,
        proveedor_contacto ? proveedor_contacto.trim() : null,
        cleanProvUrl,
        cleanPrecio,
        Boolean(en_stock),
      ]
    );

    logAudit(req, {
      accion: 'CREAR_MATERIAL',
      entidad: 'MATERIAL',
      entidad_id: result.rows[0].id,
      detalle: `${result.rows[0].codigo_interno || ''} ${result.rows[0].titulo}`.trim(),
    });
    res.status(201).json({
      message: 'Material creado exitosamente en PostgreSQL.',
      material: result.rows[0],
    });
  } catch (error) {
    console.error('Error al crear material en PostgreSQL:', error.message);
    res.status(500).json({
      error: 'No se pudo crear el material en PostgreSQL.',
      details: error.message,
    });
  }
});

// PUT /api/materiales/:id - Actualizar material completo
router.put('/:id', requirePerm('puede_editar'), async (req, res) => {
  const { id } = req.params;
  const {
    codigo_sap,
    codigo_interno,
    titulo,
    categoria,
    descripcion,
    especificaciones,
    titulo_en,
    descripcion_en,
    titulo_cn,
    descripcion_cn,
    unidad_medida,
    unidad_medida_cn,
    imagen_url,
    dibujo_tecnico_url,
    datasheet_url,
    norma_tecnica,
    nivel_tension,
    material_base,
    proveedor_nombre,
    proveedor_contacto,
    proveedor_url,
    precio_referencia,
    en_stock,
  } = req.body;

  if (!titulo || !titulo.trim() || !categoria || !categoria.trim()) {
    return res.status(400).json({
      error: 'Los campos "titulo" y "categoria" son obligatorios.',
    });
  }

  try {
    const prevRes = await pool.query(
      `SELECT codigo_sap, codigo_interno, titulo_en, descripcion_en, titulo_cn, descripcion_cn,
              unidad_medida, unidad_medida_cn, imagen_url, dibujo_tecnico_url
       FROM materiales WHERE id = $1`,
      [id]
    );
    const prev = prevRes.rows[0] || {};
    const oldImgUrl = prev.imagen_url;
    const oldDrawingUrl = prev.dibujo_tecnico_url;

    const pickField = (key, val) =>
      Object.prototype.hasOwnProperty.call(req.body, key)
        ? val && String(val).trim() !== ''
          ? String(val).trim()
          : null
        : prev[key] ?? null;

    const cleanSap = pickField('codigo_sap', codigo_sap);
    const cleanCodigo = pickField('codigo_interno', codigo_interno);
    const cleanTitleEn = pickField('titulo_en', titulo_en);
    const cleanDescEn = pickField('descripcion_en', descripcion_en);
    const cleanTitleCn = pickField('titulo_cn', titulo_cn);
    const cleanDescCn = pickField('descripcion_cn', descripcion_cn);
    const cleanUnidad = pickField('unidad_medida', unidad_medida);
    const cleanUnidadCn = pickField('unidad_medida_cn', unidad_medida_cn);

    const cleanImg = imagen_url && imagen_url.trim() !== '' ? imagen_url.trim() : null;
    const hasDrawingField = Object.prototype.hasOwnProperty.call(
      req.body,
      'dibujo_tecnico_url'
    );
    const cleanDrawing = hasDrawingField
      ? dibujo_tecnico_url && dibujo_tecnico_url.trim() !== ''
        ? dibujo_tecnico_url.trim()
        : null
      : oldDrawingUrl ?? null;
    const cleanPdf = datasheet_url && datasheet_url.trim() !== '' ? datasheet_url.trim() : null;
    const cleanProvUrl = proveedor_url && proveedor_url.trim() !== '' ? proveedor_url.trim() : null;
    const cleanPrecio =
      precio_referencia !== undefined && precio_referencia !== '' && precio_referencia !== null
        ? Number(precio_referencia)
        : null;

    const result = await pool.query(
      `UPDATE materiales
       SET
         codigo_sap = $1,
         codigo_interno = $2,
         titulo = $3,
         categoria = $4,
         descripcion = $5,
         especificaciones = $6,
         titulo_en = $7,
         descripcion_en = $8,
         titulo_cn = $9,
         descripcion_cn = $10,
         unidad_medida = $11,
         unidad_medida_cn = $12,
         imagen_url = $13,
         dibujo_tecnico_url = $14,
         datasheet_url = COALESCE($15, datasheet_url),
         norma_tecnica = COALESCE($16, norma_tecnica),
         nivel_tension = COALESCE($17, nivel_tension),
         material_base = COALESCE($18, material_base),
         proveedor_nombre = $19,
         proveedor_contacto = $20,
         proveedor_url = $21,
         precio_referencia = $22,
         en_stock = $23,
         updated_at = CURRENT_TIMESTAMP
       WHERE id = $24
       RETURNING
         id,
         codigo_sap,
         codigo_interno,
         titulo,
         categoria,
         descripcion,
         especificaciones,
         titulo_en,
         descripcion_en,
         titulo_cn,
         descripcion_cn,
         unidad_medida,
         unidad_medida_cn,
         imagen_url,
         dibujo_tecnico_url,
         datasheet_url,
         norma_tecnica,
         nivel_tension,
         material_base,
         proveedor_nombre,
         proveedor_contacto,
         proveedor_url,
         precio_referencia,
         en_stock,
         updated_at`,
      [
        cleanSap,
        cleanCodigo,
        titulo.trim().toUpperCase(),
        categoria.trim(),
        (descripcion || '').trim(),
        (especificaciones || '').trim(),
        cleanTitleEn,
        cleanDescEn,
        cleanTitleCn,
        cleanDescCn,
        cleanUnidad,
        cleanUnidadCn,
        cleanImg,
        cleanDrawing,
        cleanPdf,
        norma_tecnica || null,
        nivel_tension || null,
        material_base || null,
        proveedor_nombre ? proveedor_nombre.trim() : null,
        proveedor_contacto ? proveedor_contacto.trim() : null,
        cleanProvUrl,
        cleanPrecio,
        en_stock !== undefined ? Boolean(en_stock) : true,
        id,
      ]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'Material no encontrado en PostgreSQL.' });
    }

    if (oldImgUrl && oldImgUrl !== cleanImg) {
      await removeOldUploadFile(oldImgUrl, id);
    }
    if (hasDrawingField && oldDrawingUrl && oldDrawingUrl !== cleanDrawing) {
      await removeOldUploadFile(oldDrawingUrl, id);
    }

    logAudit(req, {
      accion: 'EDITAR_MATERIAL',
      entidad: 'MATERIAL',
      entidad_id: result.rows[0].id,
      detalle: `${result.rows[0].codigo_interno || ''} ${result.rows[0].titulo}`.trim(),
    });
    res.json({
      message: 'Material actualizado correctamente en PostgreSQL.',
      material: result.rows[0],
    });
  } catch (error) {
    console.error('Error al actualizar material en PostgreSQL:', error.message);
    res.status(500).json({
      error: 'No se pudo actualizar el material en PostgreSQL.',
      details: error.message,
    });
  }
});

// PATCH /api/materiales/:id/stock - Cambiar disponibilidad de stock
router.patch('/:id/stock', requirePerm('puede_editar'), async (req, res) => {
  const { id } = req.params;
  const { en_stock } = req.body;

  try {
    const result = await pool.query(
      `UPDATE materiales
       SET en_stock = $1, updated_at = CURRENT_TIMESTAMP
       WHERE id = $2
       RETURNING id, titulo, en_stock, updated_at`,
      [Boolean(en_stock), id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'Material no encontrado en PostgreSQL.' });
    }

    res.json({
      message: 'Estado de stock actualizado en PostgreSQL.',
      material: result.rows[0],
    });
  } catch (error) {
    console.error('Error al actualizar stock en PostgreSQL:', error.message);
    res.status(500).json({
      error: 'No se pudo actualizar el stock en PostgreSQL.',
      details: error.message,
    });
  }
});

// DELETE /api/materiales/:id - Eliminar material y limpiar archivos huérfanos
router.delete('/:id', requirePerm('puede_eliminar'), async (req, res) => {
  const { id } = req.params;

  try {
    const result = await pool.query(
      'DELETE FROM materiales WHERE id = $1 RETURNING id, titulo, imagen_url, dibujo_tecnico_url, datasheet_url',
      [id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'Material no encontrado en PostgreSQL.' });
    }

    const deleted = result.rows[0];
    if (deleted.imagen_url) {
      await removeOldUploadFile(deleted.imagen_url, id);
    }
    if (deleted.dibujo_tecnico_url) {
      await removeOldUploadFile(deleted.dibujo_tecnico_url, id);
    }
    if (deleted.datasheet_url) {
      await removeOldUploadFile(deleted.datasheet_url, id);
    }

    logAudit(req, {
      accion: 'ELIMINAR_MATERIAL',
      entidad: 'MATERIAL',
      entidad_id: deleted.id,
      detalle: deleted.titulo,
    });
    res.json({
      message: 'Material eliminado de PostgreSQL correctamente.',
      deleted,
    });
  } catch (error) {
    console.error('Error al eliminar material en PostgreSQL:', error.message);
    res.status(500).json({
      error: 'No se pudo eliminar el material en PostgreSQL.',
      details: error.message,
    });
  }
});

// PUT /api/materiales/:id/imagen - Actualizar foto del material
router.put('/:id/imagen', requirePerm('puede_editar'), async (req, res) => {
  const { id } = req.params;
  const { imagen_url } = req.body;

  try {
    const prevRes = await pool.query('SELECT imagen_url FROM materiales WHERE id = $1', [id]);
    const oldImgUrl = prevRes.rows[0]?.imagen_url;

    const cleanUrl = imagen_url && imagen_url.trim() !== '' ? imagen_url.trim() : null;
    const result = await pool.query(
      `UPDATE materiales
       SET imagen_url = $1, updated_at = CURRENT_TIMESTAMP
       WHERE id = $2
       RETURNING id, titulo, categoria, descripcion, especificaciones, imagen_url, dibujo_tecnico_url, datasheet_url, en_stock, updated_at`,
      [cleanUrl, id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'Material no encontrado en PostgreSQL.' });
    }

    if (oldImgUrl && oldImgUrl !== cleanUrl) {
      await removeOldUploadFile(oldImgUrl, id);
    }

    res.json({
      message: 'URL de imagen actualizada en PostgreSQL correctamente.',
      material: result.rows[0],
    });
  } catch (error) {
    console.error('Error al actualizar imagen por ID en PostgreSQL:', error.message);
    res.status(500).json({
      error: 'No se pudo actualizar la imagen en PostgreSQL.',
      details: error.message,
    });
  }
});

// POST /api/materiales/:id/upload-datasheet - Subir archivo PDF de ficha técnica
router.post('/:id/upload-datasheet', requirePerm('puede_editar'), (req, res) => {
  uploadPdf.single('datasheet')(req, res, async (err) => {
    if (err) {
      return res.status(400).json({
        error: err.message || 'Error al subir el archivo PDF.',
      });
    }
    if (!req.file) {
      return res.status(400).json({
        error: 'No se seleccionó ningún archivo PDF.',
      });
    }

    const { id } = req.params;
    const proto =
      (req.headers['x-forwarded-proto'] || '').split(',')[0].trim() || req.protocol;

    try {
      const pdfUrl = await persistUploadedFile({
        filename: req.file.filename,
        mimeType: req.file.mimetype || 'application/pdf',
        filePath: req.file.path,
        protoHost: `${proto}://${req.get('host')}`,
      });
      const prevRes = await pool.query('SELECT datasheet_url FROM materiales WHERE id = $1', [id]);
      const oldPdfUrl = prevRes.rows[0]?.datasheet_url;

      const result = await pool.query(
        `UPDATE materiales
         SET datasheet_url = $1, updated_at = CURRENT_TIMESTAMP
         WHERE id = $2
         RETURNING id, titulo, categoria, datasheet_url, updated_at`,
        [pdfUrl, id]
      );

      if (result.rowCount === 0) {
        return res.status(404).json({ error: 'Material no encontrado en PostgreSQL.' });
      }

      if (oldPdfUrl && oldPdfUrl !== pdfUrl) {
        await removeOldUploadFile(oldPdfUrl, id);
      }

      res.status(201).json({
        message: 'Hoja de datos PDF subida y asociada al material en PostgreSQL.',
        datasheet_url: pdfUrl,
        material: result.rows[0],
      });
    } catch (dbErr) {
      console.error('Error guardando datasheet_url en PostgreSQL:', dbErr.message);
      res.status(500).json({
        error: 'No se pudo guardar el enlace del PDF en PostgreSQL.',
        details: dbErr.message,
      });
    }
  });
});

// PUT /api/materiales/:id/datasheet - Actualizar o quitar URL de datasheet PDF
router.put('/:id/datasheet', requirePerm('puede_editar'), async (req, res) => {
  const { id } = req.params;
  const { datasheet_url } = req.body;

  try {
    const prevRes = await pool.query('SELECT datasheet_url FROM materiales WHERE id = $1', [id]);
    const oldPdfUrl = prevRes.rows[0]?.datasheet_url;

    const cleanUrl = datasheet_url && datasheet_url.trim() !== '' ? datasheet_url.trim() : null;
    const result = await pool.query(
      `UPDATE materiales
       SET datasheet_url = $1, updated_at = CURRENT_TIMESTAMP
       WHERE id = $2
       RETURNING id, titulo, datasheet_url, updated_at`,
      [cleanUrl, id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'Material no encontrado en PostgreSQL.' });
    }

    if (oldPdfUrl && oldPdfUrl !== cleanUrl) {
      await removeOldUploadFile(oldPdfUrl, id);
    }

    res.json({
      message: 'Ficha técnica PDF actualizada en PostgreSQL.',
      material: result.rows[0],
    });
  } catch (error) {
    console.error('Error al actualizar datasheet_url en PostgreSQL:', error.message);
    res.status(500).json({
      error: 'No se pudo actualizar el datasheet en PostgreSQL.',
      details: error.message,
    });
  }
});

// POST /api/materiales/:id/upload-dibujo - Subir dibujo técnico (imagen o PDF)
router.post('/:id/upload-dibujo', requirePerm('puede_editar'), (req, res) => {
  uploadDrawing.single('dibujo')(req, res, async (err) => {
    if (err) {
      return res.status(400).json({
        error: err.message || 'Error al subir el dibujo técnico.',
      });
    }
    if (!req.file) {
      return res.status(400).json({
        error: 'No se seleccionó ningún archivo de dibujo técnico.',
      });
    }

    const { id } = req.params;
    const proto =
      (req.headers['x-forwarded-proto'] || '').split(',')[0].trim() || req.protocol;

    try {
      const drawingUrl = await persistUploadedFile({
        filename: req.file.filename,
        mimeType: req.file.mimetype,
        filePath: req.file.path,
        protoHost: `${proto}://${req.get('host')}`,
      });
      const prevRes = await pool.query(
        'SELECT dibujo_tecnico_url FROM materiales WHERE id = $1',
        [id]
      );
      const oldDrawingUrl = prevRes.rows[0]?.dibujo_tecnico_url;

      const result = await pool.query(
        `UPDATE materiales
         SET dibujo_tecnico_url = $1, updated_at = CURRENT_TIMESTAMP
         WHERE id = $2
         RETURNING id, titulo, categoria, dibujo_tecnico_url, updated_at`,
        [drawingUrl, id]
      );

      if (result.rowCount === 0) {
        return res.status(404).json({ error: 'Material no encontrado en PostgreSQL.' });
      }

      if (oldDrawingUrl && oldDrawingUrl !== drawingUrl) {
        await removeOldUploadFile(oldDrawingUrl, id);
      }

      res.status(201).json({
        message: 'Dibujo técnico subido y asociado al material en PostgreSQL.',
        dibujo_tecnico_url: drawingUrl,
        material: result.rows[0],
      });
    } catch (dbErr) {
      console.error('Error guardando dibujo_tecnico_url en PostgreSQL:', dbErr.message);
      res.status(500).json({
        error: 'No se pudo guardar el dibujo técnico en PostgreSQL.',
        details: dbErr.message,
      });
    }
  });
});

// PUT /api/materiales/:id/dibujo - Actualizar o quitar URL de dibujo técnico
router.put('/:id/dibujo', requirePerm('puede_editar'), async (req, res) => {
  const { id } = req.params;
  const { dibujo_tecnico_url } = req.body;

  try {
    const prevRes = await pool.query(
      'SELECT dibujo_tecnico_url FROM materiales WHERE id = $1',
      [id]
    );
    const oldDrawingUrl = prevRes.rows[0]?.dibujo_tecnico_url;

    const cleanUrl =
      dibujo_tecnico_url && dibujo_tecnico_url.trim() !== ''
        ? dibujo_tecnico_url.trim()
        : null;
    const result = await pool.query(
      `UPDATE materiales
       SET dibujo_tecnico_url = $1, updated_at = CURRENT_TIMESTAMP
       WHERE id = $2
       RETURNING id, titulo, dibujo_tecnico_url, updated_at`,
      [cleanUrl, id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'Material no encontrado en PostgreSQL.' });
    }

    if (oldDrawingUrl && oldDrawingUrl !== cleanUrl) {
      await removeOldUploadFile(oldDrawingUrl, id);
    }

    res.json({
      message: 'Dibujo técnico actualizado en PostgreSQL.',
      material: result.rows[0],
    });
  } catch (error) {
    console.error('Error al actualizar dibujo_tecnico_url en PostgreSQL:', error.message);
    res.status(500).json({
      error: 'No se pudo actualizar el dibujo técnico en PostgreSQL.',
      details: error.message,
    });
  }
});

module.exports = router;
