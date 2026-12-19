const express = require('express');
const crypto = require('crypto');
const { pool } = require('../config/db');
const { hashPassword, verifyPassword } = require('../database/initDb');
const { createAuthToken, requireAuth } = require('../middleware/auth');
const { createRateLimiter } = require('../middleware/rateLimit');
const { logAudit } = require('../utils/audit');
const { sendPasswordResetEmail } = require('../utils/mailer');

const router = express.Router();

const loginLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 12,
  message: 'Demasiados intentos de inicio de sesión. Espera 15 minutos antes de reintentar.',
});

const forgotLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 5,
  message: 'Demasiadas solicitudes de recuperación. Espera 15 minutos.',
});

const resetLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: 'Demasiados intentos de verificación de código. Espera 15 minutos.',
});

// POST /api/auth/login - Iniciar sesión (con usuario o correo) y obtener perfil + permisos
router.post('/login', loginLimiter, async (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ error: 'Ingresa tu usuario/correo y contraseña.' });
  }

  try {
    const cleanUser = username.trim().toLowerCase();

    const result = await pool.query(
      `SELECT
         id, username, email, password_hash, nombre_completo, cargo, rol,
         puede_crear, puede_editar, puede_eliminar,
         puede_computos, puede_exportar, puede_usuarios, activo
       FROM usuarios
       WHERE LOWER(username) = $1 OR LOWER(email) = $1`,
      [cleanUser]
    );

    if (result.rowCount === 0) {
      return res.status(401).json({ error: 'Usuario, correo o contraseña incorrectos.' });
    }

    const row = result.rows[0];
    if (!verifyPassword(password, row.password_hash)) {
      return res.status(401).json({ error: 'Usuario, correo o contraseña incorrectos.' });
    }

    if (!row.activo) {
      return res.status(403).json({
        error: 'Esta cuenta de usuario se encuentra desactivada. Contacta al Administrador.',
      });
    }

    // Migrar automáticamente hashes SHA-256 antiguos a scrypt con salt
    if (row.password_hash && !row.password_hash.startsWith('scrypt:')) {
      const upgradedHash = hashPassword(password);
      await pool
        .query('UPDATE usuarios SET password_hash = $1 WHERE id = $2', [upgradedHash, row.id])
        .catch(() => {});
    }

    const { password_hash, ...user } = row;
    const token = createAuthToken(user.id, user.username);
    logAudit(req, {
      accion: 'LOGIN',
      entidad: 'AUTH',
      entidad_id: user.id,
      detalle: `Inicio de sesión (${user.rol})`,
      usuario: user,
    });
    res.json({
      message: `Bienvenido, ${user.nombre_completo}`,
      token,
      user,
    });
  } catch (error) {
    console.error('Error en login:', error.message);
    res.status(500).json({ error: 'Error al autenticar en PostgreSQL.' });
  }
});

// POST /api/auth/forgot-password - Solicitar código de recuperación de contraseña (sin enumerar usuarios)
router.post('/forgot-password', forgotLimiter, async (req, res) => {
  const { identifier } = req.body;
  if (!identifier || !identifier.trim()) {
    return res.status(400).json({
      error: 'Ingresa tu correo electrónico o nombre de usuario registrado.',
    });
  }

  try {
    const cleanId = identifier.trim().toLowerCase();
    const result = await pool.query(
      `SELECT id, username, email, nombre_completo
       FROM usuarios
       WHERE LOWER(email) = $1 OR LOWER(username) = $1`,
      [cleanId]
    );

    if (result.rowCount > 0) {
      const user = result.rows[0];
      const code = String(crypto.randomInt(100000, 1000000));

      await pool.query(
        `UPDATE usuarios
         SET reset_code = $1, reset_expires = CURRENT_TIMESTAMP + INTERVAL '15 minutes'
         WHERE id = $2`,
        [code, user.id]
      );

      if (user.email) {
        try {
          const mailRes = await sendPasswordResetEmail({
            to: user.email,
            username: user.username,
            nombreCompleto: user.nombre_completo,
            code,
          });
          if (!mailRes.sent) {
            console.log(
              `[RECUPERACIÓN DE CLAVE] (${mailRes.reason || 'console'}) Usuario: ${user.username} (${user.email}) -> Código: ${code}`
            );
          }
        } catch (mailErr) {
          console.error('[MAILER ERROR]', mailErr.message);
          console.log(
            `[RECUPERACIÓN DE CLAVE FALLBACK] Usuario: ${user.username} (${user.email}) -> Código: ${code}`
          );
        }
      } else {
        console.log(
          `[RECUPERACIÓN DE CLAVE] Usuario sin correo: ${user.username} -> Código: ${code}`
        );
      }

      logAudit(req, {
        accion: 'FORGOT_PASSWORD',
        entidad: 'AUTH',
        entidad_id: user.id,
        detalle: `Solicitud de código de recuperación para ${user.username}`,
        usuario: user,
      });
    }

    res.json({
      message:
        'Si la cuenta existe, se generó y envió un código de recuperación temporal (válido por 15 min). Si no llega en unos minutos, solicítalo al Administrador.',
    });
  } catch (error) {
    console.error('Error en forgot-password:', error.message);
    res.status(500).json({ error: 'Error al generar el código de recuperación.' });
  }
});

// POST /api/auth/reset-password - Verificar código y actualizar la nueva contraseña en PostgreSQL
router.post('/reset-password', resetLimiter, async (req, res) => {
  const { identifier, reset_code, new_password } = req.body;
  if (!identifier || !reset_code || !new_password) {
    return res.status(400).json({
      error: 'Todos los campos (usuario/correo, código de verificación y nueva contraseña) son obligatorios.',
    });
  }

  if (String(new_password).trim().length < 5) {
    return res.status(400).json({
      error: 'La nueva contraseña debe tener al menos 5 caracteres.',
    });
  }

  try {
    const cleanId = identifier.trim().toLowerCase();
    const cleanCode = String(reset_code).trim();

    const result = await pool.query(
      `SELECT id, username, email, reset_code, reset_expires
       FROM usuarios
       WHERE (LOWER(email) = $1 OR LOWER(username) = $1)`,
      [cleanId]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'Usuario no encontrado.' });
    }

    const user = result.rows[0];
    const storedBuf = Buffer.from(String(user.reset_code || ''), 'utf8');
    const cleanBuf = Buffer.from(cleanCode, 'utf8');
    const codeMatches =
      storedBuf.length > 0 &&
      storedBuf.length === cleanBuf.length &&
      crypto.timingSafeEqual(storedBuf, cleanBuf);
    if (!codeMatches) {
      return res.status(400).json({
        error: 'El código de verificación es incorrecto.',
      });
    }

    if (user.reset_expires && new Date(user.reset_expires) < new Date()) {
      return res.status(400).json({
        error: 'El código de recuperación ha expirado. Solicita uno nuevo.',
      });
    }

    const newHash = hashPassword(new_password.trim());
    await pool.query(
      `UPDATE usuarios
       SET password_hash = $1, reset_code = NULL, reset_expires = NULL
       WHERE id = $2`,
      [newHash, user.id]
    );

    logAudit(req, {
      accion: 'RESET_PASSWORD',
      entidad: 'AUTH',
      entidad_id: user.id,
      detalle: `Contraseña restablecida para ${user.username}`,
      usuario: user,
    });

    res.json({
      message: `La contraseña del usuario "${user.username}" ha sido actualizada exitosamente. Ya puedes iniciar sesión.`,
    });
  } catch (error) {
    console.error('Error en reset-password:', error.message);
    res.status(500).json({ error: 'No se pudo restablecer la contraseña en PostgreSQL.' });
  }
});

// GET /api/auth/me - Obtener sesión actual validando contra PostgreSQL
router.get('/me', requireAuth, async (req, res) => {
  res.json({ user: req.user });
});

module.exports = router;
