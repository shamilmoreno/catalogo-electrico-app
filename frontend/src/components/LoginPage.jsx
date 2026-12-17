import React, { useState } from 'react';
import { API_BASE, normalizeApiBase } from '../utils/api';

async function parseSafeJson(res) {
  const text = await res.text();
  try {
    return text ? JSON.parse(text) : {};
  } catch {
    return {
      error: `El servidor respondió con estado ${res.status} (${res.statusText || 'Error de red'}).`,
    };
  }
}

export default function LoginPage({
  onLoginSuccess,
  onEnterDemo,
  apiBaseUrl = API_BASE,
}) {
  const cleanBaseUrl = normalizeApiBase(apiBaseUrl || API_BASE);

  // Modos: 'login' | 'forgot' | 'reset'
  const [view, setView] = useState('login');

  // Estado Login
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);

  // Estado Recuperación de Contraseña
  const [identifier, setIdentifier] = useState('');
  const [resetCode, setResetCode] = useState('');
  const [generatedCodePreview, setGeneratedCodePreview] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccessMsg('');

    try {
      const res = await fetch(`${cleanBaseUrl}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });
      const data = await parseSafeJson(res);
      if (!res.ok) {
        throw new Error(data.error || 'Error de autenticación');
      }

      if (!data.user || !data.token) {
        throw new Error(
          data.error ||
            'Respuesta inválida del servidor. Verifica la URL de la API en Render.'
        );
      }
      onLoginSuccess(data.user, data.token);
    } catch (err) {
      if (err instanceof TypeError) {
        setError(
          'No se pudo conectar con el servidor Backend. Verifica que el servicio en Render esté activo.'
        );
      } else {
        setError(err.message || 'No se pudo conectar con el servidor de autenticación.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleRequestResetCode = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccessMsg('');

    try {
      const res = await fetch(`${cleanBaseUrl}/auth/forgot-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier }),
      });
      const data = await parseSafeJson(res);
      if (!res.ok) {
        throw new Error(data.error || 'No se pudo procesar la solicitud.');
      }

      setGeneratedCodePreview(data.reset_code_preview || '');
      setResetCode(data.reset_code_preview || '');
      setSuccessMsg(
        data.message ||
          `Código de verificación generado para ${data.email || data.username}. Ingresa el código de 6 dígitos y tu nueva contraseña.`
      );
      setView('reset');
    } catch (err) {
      if (err instanceof TypeError) {
        setError(
          'No se pudo conectar con el servidor Backend para solicitar el código.'
        );
      } else {
        setError(err.message || 'Error al solicitar recuperación de contraseña.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    if (newPassword !== confirmPassword) {
      setError('Las contraseñas ingresadas no coinciden.');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(`${cleanBaseUrl}/auth/reset-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          identifier,
          reset_code: resetCode,
          new_password: newPassword,
        }),
      });
      const data = await parseSafeJson(res);
      if (!res.ok) {
        throw new Error(data.error || 'No se pudo actualizar la contraseña.');
      }

      setSuccessMsg(data.message);
      setUsername(identifier);
      setPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setView('login');
    } catch (err) {
      setError(err.message || 'Error al restablecer la contraseña.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-zinc-950 bg-tech-grid text-white flex flex-col justify-center items-center p-4 sm:p-6 relative overflow-hidden">
      {/* Iluminación ambiental corporativa sutil */}
      <div className="pointer-events-none absolute -top-40 left-1/2 -translate-x-1/2 w-[680px] h-[340px] bg-servimeta-700/20 blur-[110px] rounded-full" />
      <div className="pointer-events-none absolute -bottom-48 right-1/4 w-[460px] h-[280px] bg-servimeta-900/20 blur-[100px] rounded-full" />

      <div className="max-w-[430px] w-full relative z-10 animate-scale-in">
        <div className="bg-zinc-900/85 backdrop-blur-xl rounded-2xl shadow-float border border-white/10 overflow-hidden">
          {/* Franja Superior Vino Corporativo refinada */}
          <div className="h-1 bg-gradient-to-r from-servimeta-900 via-servimeta-500 to-amber-500/70" />

          <div className="p-6 sm:p-8">
            {/* Cabecera Corporativa Servimeta C.A. */}
            <div className="flex flex-col items-center text-center mb-6 pb-6 border-b border-white/10">
              {/* Logo de Servimeta oculto temporalmente
              <div className="bg-white px-5 py-3 rounded-xl shadow-md border border-zinc-200 mb-3.5 w-full flex items-center justify-center">
                <img
                  src="/logo-servimeta.png"
                  alt="Servimeta C.A. - RIF: J-30786992-5"
                  className="h-14 sm:h-16 w-auto object-contain"
                />
              </div>
              */}
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-servimeta-600 to-servimeta-900 border border-servimeta-400/30 shadow-lg flex items-center justify-center mb-3.5">
                <i className="fa-solid fa-bolt text-xl text-white"></i>
              </div>
              <span className="text-[10px] font-mono font-semibold uppercase tracking-[0.2em] text-servimeta-300 mb-1">
                Servimeta C.A. • Ingeniería & Procura
              </span>
              <h1 className="font-display text-lg sm:text-xl font-extrabold tracking-tight text-white">
                Catálogo Técnico Eléctrico
              </h1>
              <p className="text-xs text-zinc-400 mt-1 max-w-xs leading-relaxed">
                Gestión de materiales normalizados, hojas de datos y cómputos métricos
              </p>
            </div>

            {/* Alertas de Error / Éxito */}
            {error && (
              <div className="mb-4 p-3 rounded-xl bg-rose-950/70 border border-rose-500/40 text-xs text-rose-200 flex items-start gap-2.5 animate-fade-in">
                <i className="fa-solid fa-circle-exclamation text-rose-400 shrink-0 mt-0.5"></i>
                <span className="leading-snug">{error}</span>
              </div>
            )}

            {successMsg && (
              <div className="mb-4 p-3 rounded-xl bg-emerald-950/70 border border-emerald-500/40 text-xs text-emerald-200 flex items-start gap-2.5 animate-fade-in">
                <i className="fa-solid fa-circle-check text-emerald-400 shrink-0 mt-0.5"></i>
                <span className="leading-snug">{successMsg}</span>
              </div>
            )}

            {/* VISTA 1: INICIAR SESIÓN */}
            {view === 'login' && (
              <>
                <h2 className="text-[11px] font-bold text-zinc-400 uppercase tracking-widest mb-4 flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-servimeta-500"></span>
                  <span>Acceso al Sistema</span>
                </h2>

                <form onSubmit={handleLogin} className="space-y-4">
                  <div>
                    <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                      Usuario o Correo Electrónico
                    </label>
                    <div className="relative">
                      <i className="fa-solid fa-user absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500 text-xs"></i>
                      <input
                        type="text"
                        required
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        placeholder="usuario@servimeta.com"
                        className="w-full pl-9 pr-4 py-2.5 bg-zinc-950/70 border border-zinc-700/80 rounded-xl text-xs text-white placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-servimeta-500/40 focus:border-servimeta-500 transition"
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="block text-xs font-medium text-zinc-300">
                        Contraseña
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          setError('');
                          setSuccessMsg('');
                          setIdentifier(username);
                          setView('forgot');
                        }}
                        className="text-[11px] text-servimeta-300 hover:text-servimeta-200 hover:underline font-medium cursor-pointer transition"
                      >
                        ¿Olvidaste tu contraseña?
                      </button>
                    </div>
                    <div className="relative">
                      <i className="fa-solid fa-lock absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500 text-xs"></i>
                      <input
                        type={showPass ? 'text' : 'password'}
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••"
                        className="w-full pl-9 pr-10 py-2.5 bg-zinc-950/70 border border-zinc-700/80 rounded-xl text-xs text-white placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-servimeta-500/40 focus:border-servimeta-500 transition"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPass(!showPass)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-200 p-1 cursor-pointer transition"
                        aria-label={showPass ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                      >
                        <i className={`fa-solid ${showPass ? 'fa-eye-slash' : 'fa-eye'} text-xs`}></i>
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-2.5 bg-gradient-to-r from-servimeta-800 to-servimeta-700 hover:from-servimeta-700 hover:to-servimeta-600 disabled:opacity-50 text-white text-xs font-bold tracking-wide rounded-xl shadow-lg shadow-servimeta-950/50 border border-servimeta-500/30 transition-all flex items-center justify-center gap-2 cursor-pointer mt-2"
                  >
                    <i className={`fa-solid ${loading ? 'fa-circle-notch fa-spin' : 'fa-right-to-bracket'}`}></i>
                    <span>{loading ? 'Verificando credenciales...' : 'Ingresar al Sistema'}</span>
                  </button>
                </form>

                {onEnterDemo && (
                  <div className="mt-6 pt-5 border-t border-white/10">
                    <button
                      type="button"
                      onClick={onEnterDemo}
                      className="w-full p-3 bg-zinc-950/60 hover:bg-zinc-800/80 rounded-xl border border-amber-500/25 hover:border-amber-400/50 transition-all flex items-center justify-between gap-3 group cursor-pointer text-left"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-8 h-8 rounded-lg bg-amber-500/15 text-amber-400 flex items-center justify-center shrink-0 border border-amber-500/20">
                          <i className="fa-solid fa-eye text-xs"></i>
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-amber-200 group-hover:text-amber-100 transition">
                            Explorar en Modo Demo
                          </p>
                          <p className="text-[11px] text-zinc-400 truncate">
                            Vista rápida de consulta sin iniciar sesión
                          </p>
                        </div>
                      </div>
                      <i className="fa-solid fa-arrow-right text-xs text-zinc-500 group-hover:text-amber-300 group-hover:translate-x-0.5 transition-all shrink-0"></i>
                    </button>
                  </div>
                )}
              </>
            )}

            {/* VISTA 2: SOLICITAR RECUPERACIÓN DE CONTRASEÑA */}
            {view === 'forgot' && (
              <>
                <div className="mb-4">
                  <h2 className="text-sm font-bold text-zinc-100 flex items-center gap-2">
                    <i className="fa-solid fa-key text-amber-400"></i>
                    <span>Recuperar Contraseña</span>
                  </h2>
                  <p className="text-xs text-zinc-400 mt-1 leading-relaxed">
                    Ingresa tu correo corporativo o usuario para generar un código de restablecimiento.
                  </p>
                </div>

                <form onSubmit={handleRequestResetCode} className="space-y-4">
                  <div>
                    <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                      Correo Electrónico o Usuario Registrado
                    </label>
                    <div className="relative">
                      <i className="fa-solid fa-envelope absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500 text-xs"></i>
                      <input
                        type="text"
                        required
                        value={identifier}
                        onChange={(e) => setIdentifier(e.target.value)}
                        placeholder="ej. usuario@servimeta.com"
                        className="w-full pl-9 pr-4 py-2.5 bg-zinc-950/70 border border-zinc-700/80 rounded-xl text-xs text-white placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-servimeta-500/40 focus:border-servimeta-500"
                      />
                    </div>
                  </div>

                  <div className="flex gap-2.5 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        setError('');
                        setView('login');
                      }}
                      className="w-1/3 py-2.5 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs font-semibold rounded-xl transition cursor-pointer"
                    >
                      Volver
                    </button>
                    <button
                      type="submit"
                      disabled={loading}
                      className="w-2/3 py-2.5 bg-servimeta-700 hover:bg-servimeta-600 disabled:opacity-50 text-white text-xs font-bold tracking-wide rounded-xl shadow-lg transition flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <i className={`fa-solid ${loading ? 'fa-circle-notch fa-spin' : 'fa-paper-plane'}`}></i>
                      <span>{loading ? 'Verificando...' : 'Generar Código'}</span>
                    </button>
                  </div>
                </form>
              </>
            )}

            {/* VISTA 3: VERIFICAR CÓDIGO Y DEFINIR NUEVA CONTRASEÑA */}
            {view === 'reset' && (
              <>
                <div className="mb-4">
                  <h2 className="text-sm font-bold text-zinc-100 flex items-center gap-2">
                    <i className="fa-solid fa-lock-open text-emerald-400"></i>
                    <span>Definir Nueva Contraseña</span>
                  </h2>
                  {generatedCodePreview && (
                    <div className="mt-2.5 p-2.5 rounded-xl bg-zinc-950/80 border border-zinc-700 text-[11px] text-zinc-300 flex items-center justify-between">
                      <span>Código de seguridad:</span>
                      <span className="font-mono font-bold text-amber-400 text-sm tracking-widest">
                        {generatedCodePreview}
                      </span>
                    </div>
                  )}
                </div>

                <form onSubmit={handleResetPassword} className="space-y-3.5">
                  <div>
                    <label className="block text-xs font-medium text-zinc-300 mb-1">
                      Código de Verificación (6 dígitos)
                    </label>
                    <input
                      type="text"
                      required
                      value={resetCode}
                      onChange={(e) => setResetCode(e.target.value)}
                      placeholder="000000"
                      className="w-full px-3.5 py-2.5 bg-zinc-950/70 border border-zinc-700/80 rounded-xl text-xs font-mono tracking-widest text-white focus:outline-none focus:ring-2 focus:ring-servimeta-500/40 focus:border-servimeta-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-zinc-300 mb-1">
                      Nueva Contraseña
                    </label>
                    <input
                      type="password"
                      required
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Ingresa tu nueva contraseña"
                      className="w-full px-3.5 py-2.5 bg-zinc-950/70 border border-zinc-700/80 rounded-xl text-xs text-white focus:outline-none focus:ring-2 focus:ring-servimeta-500/40 focus:border-servimeta-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-zinc-300 mb-1">
                      Confirmar Nueva Contraseña
                    </label>
                    <input
                      type="password"
                      required
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Repite la nueva contraseña"
                      className="w-full px-3.5 py-2.5 bg-zinc-950/70 border border-zinc-700/80 rounded-xl text-xs text-white focus:outline-none focus:ring-2 focus:ring-servimeta-500/40 focus:border-servimeta-500"
                    />
                  </div>

                  <div className="flex gap-2.5 pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        setError('');
                        setView('login');
                      }}
                      className="w-1/3 py-2.5 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs font-semibold rounded-xl transition cursor-pointer"
                    >
                      Cancelar
                    </button>
                    <button
                      type="submit"
                      disabled={loading}
                      className="w-2/3 py-2.5 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-bold tracking-wide rounded-xl shadow-lg transition flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <i className={`fa-solid ${loading ? 'fa-circle-notch fa-spin' : 'fa-check'}`}></i>
                      <span>{loading ? 'Guardando...' : 'Guardar Nueva Clave'}</span>
                    </button>
                  </div>
                </form>
              </>
            )}
          </div>

          {/* Pie Corporativo */}
          <div className="bg-zinc-950/70 px-6 py-3 border-t border-white/5 flex items-center justify-between text-[11px] text-zinc-500">
            <span className="font-semibold text-zinc-400">Servimeta C.A.</span>
            <span className="font-mono">RIF: J-30786992-5</span>
          </div>
        </div>
      </div>
    </div>
  );
}
