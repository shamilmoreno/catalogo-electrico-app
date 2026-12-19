// Servicio de correo transaccional sin dependencias externas (Node 18+ fetch)
// Soporta Resend API (RESEND_API_KEY) y Brevo API (BREVO_API_KEY).
// Si no hay proveedor configurado, hace respaldo en consola sin romper el flujo.

function getMailerProvider() {
  if (process.env.RESEND_API_KEY && process.env.RESEND_API_KEY.trim()) {
    return 'resend';
  }
  if (process.env.BREVO_API_KEY && process.env.BREVO_API_KEY.trim()) {
    return 'brevo';
  }
  return 'console';
}

function getMailFrom() {
  return (process.env.MAIL_FROM || '').trim();
}

async function sendEmail({ to, subject, text, html }) {
  const recipient = String(to || '').trim();
  if (!recipient) {
    return { sent: false, provider: 'none', reason: 'Usuario sin correo registrado.' };
  }

  const provider = getMailerProvider();
  const from = getMailFrom();

  if (provider === 'resend') {
    if (!from) {
      return {
        sent: false,
        provider: 'resend',
        reason: 'Falta la variable de entorno MAIL_FROM.',
      };
    }
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY.trim()}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from,
        to: [recipient],
        subject,
        text,
        html,
      }),
    });
    if (!res.ok) {
      const errBody = await res.text().catch(() => '');
      throw new Error(`Resend HTTP ${res.status}: ${errBody.slice(0, 300)}`);
    }
    const data = await res.json().catch(() => ({}));
    return { sent: true, provider: 'resend', id: data.id || null };
  }

  if (provider === 'brevo') {
    if (!from) {
      return {
        sent: false,
        provider: 'brevo',
        reason: 'Falta la variable de entorno MAIL_FROM.',
      };
    }
    const fromMatch = from.match(/^(.*?)<([^>]+)>$/);
    const sender = fromMatch
      ? { name: fromMatch[1].trim().replace(/^"|"$/g, ''), email: fromMatch[2].trim() }
      : { email: from };

    const res = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {
        'api-key': process.env.BREVO_API_KEY.trim(),
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        sender,
        to: [{ email: recipient }],
        subject,
        textContent: text,
        htmlContent: html,
      }),
    });
    if (!res.ok) {
      const errBody = await res.text().catch(() => '');
      throw new Error(`Brevo HTTP ${res.status}: ${errBody.slice(0, 300)}`);
    }
    const data = await res.json().catch(() => ({}));
    return { sent: true, provider: 'brevo', id: data.messageId || null };
  }

  // Modo respaldo en consola cuando aún no se configuran llaves SMTP/API
  console.log(`[MAILER CONSOLE] Para: ${recipient} | Asunto: ${subject}\n${text}`);
  return { sent: false, provider: 'console', reason: 'Sin RESEND_API_KEY ni BREVO_API_KEY.' };
}

async function sendPasswordResetEmail({ to, username, nombreCompleto, code }) {
  const safeName = String(nombreCompleto || username || 'Usuario').replace(
    /[&<>"']/g,
    (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch])
  );
  const safeCode = String(code || '').replace(/[^0-9A-Za-z-]/g, '');

  const subject = 'Servimeta C.A. — Código de recuperación de contraseña';
  const text = [
    `Hola ${nombreCompleto || username},`,
    '',
    `Tu código temporal para restablecer la contraseña del Catálogo Eléctrico es: ${safeCode}`,
    '',
    'Este código expira en 15 minutos. Si no solicitaste este cambio, ignora este mensaje.',
  ].join('\n');

  const html = `
    <div style="font-family:'Segoe UI',Arial,sans-serif;max-width:520px;margin:0 auto;padding:24px;border:1px solid #e4e4e7;border-radius:12px;background:#ffffff;color:#18181b;">
      <div style="border-bottom:3px solid #601717;padding-bottom:12px;margin-bottom:18px;">
        <strong style="font-size:16px;color:#09090b;">Servimeta C.A.</strong>
        <div style="font-size:12px;color:#601717;font-weight:600;">Catálogo Técnico de Materiales Eléctricos</div>
      </div>
      <p style="font-size:14px;margin:0 0 12px 0;">Hola <strong>${safeName}</strong>,</p>
      <p style="font-size:13px;color:#3f3f46;margin:0 0 16px 0;">
        Usa el siguiente código temporal para restablecer tu contraseña (válido por <strong>15 minutos</strong>):
      </p>
      <div style="text-align:center;margin:20px 0;">
        <span style="display:inline-block;font-family:monospace;font-size:28px;font-weight:800;letter-spacing:6px;background:#fdf3f3;color:#601717;border:2px dashed #e27676;border-radius:10px;padding:12px 24px;">
          ${safeCode}
        </span>
      </div>
      <p style="font-size:11.5px;color:#71717a;margin:18px 0 0 0;">
        Si no solicitaste este cambio, puedes ignorar este correo de forma segura.
      </p>
    </div>
  `;

  return sendEmail({ to, subject, text, html });
}

module.exports = {
  getMailerProvider,
  sendEmail,
  sendPasswordResetEmail,
};
