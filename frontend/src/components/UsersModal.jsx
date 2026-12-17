import React, { useState, useEffect } from 'react';
import { apiFetch } from '../utils/api';

export const ROLE_PRESETS = {
  ADMIN: {
    label: 'Administrador General',
    badge: 'bg-servimeta-50 text-servimeta-800 border-servimeta-200',
    perms: {
      puede_crear: true,
      puede_editar: true,
      puede_eliminar: true,
      puede_computos: true,
      puede_exportar: true,
      puede_usuarios: true,
    },
  },
  INGENIERO: {
    label: 'Ingeniero / Editor Técnico',
    badge: 'bg-zinc-100 text-zinc-900 border-zinc-300',
    perms: {
      puede_crear: true,
      puede_editar: true,
      puede_eliminar: false,
      puede_computos: true,
      puede_exportar: true,
      puede_usuarios: false,
    },
  },
  ANALISTA: {
    label: 'Analista de Procura / Compras',
    badge: 'bg-amber-50 text-amber-800 border-amber-200',
    perms: {
      puede_crear: false,
      puede_editar: false,
      puede_eliminar: false,
      puede_computos: true,
      puede_exportar: true,
      puede_usuarios: false,
    },
  },
  VISOR: {
    label: 'Consulta / Solo Lectura (Sin Descarga)',
    badge: 'bg-zinc-100 text-zinc-600 border-zinc-200',
    perms: {
      puede_crear: false,
      puede_editar: false,
      puede_eliminar: false,
      puede_computos: false,
      puede_exportar: false,
      puede_usuarios: false,
    },
  },
};

export default function UsersModal({
  isOpen,
  onClose,
  currentUser,
  onCurrentUserUpdated,
  apiBaseUrl = 'http://localhost:3000/api',
}) {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [editingUser, setEditingUser] = useState(null);

  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [nombreCompleto, setNombreCompleto] = useState('');
  const [cargo, setCargo] = useState('');
  const [rol, setRol] = useState('VISOR');
  const [perms, setPerms] = useState(ROLE_PRESETS.VISOR.perms);
  const [activo, setActivo] = useState(true);
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState(null);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const res = await apiFetch('/usuarios');
      if (res.ok) {
        const data = await res.json();
        setUsers(data);
      }
    } catch (e) {
      console.error('Error cargando usuarios:', e);
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setEditingUser(null);
    setUsername('');
    setEmail('');
    setPassword('');
    setNombreCompleto('');
    setCargo('');
    setRol('VISOR');
    setPerms(ROLE_PRESETS.VISOR.perms);
    setActivo(true);
  };

  useEffect(() => {
    if (isOpen) {
      setStatusMsg(null);
      resetForm();
      fetchUsers();
      const handleEsc = (e) => {
        if (e.key === 'Escape') onClose();
      };
      window.addEventListener('keydown', handleEsc);
      return () => window.removeEventListener('keydown', handleEsc);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSelectRolePreset = (newRol) => {
    setRol(newRol);
    if (ROLE_PRESETS[newRol]) {
      setPerms({ ...ROLE_PRESETS[newRol].perms });
    }
  };

  const handleTogglePerm = (key) => {
    setPerms((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleEditClick = (u) => {
    setEditingUser(u);
    setUsername(u.username);
    setEmail(u.email || '');
    setPassword('');
    setNombreCompleto(u.nombre_completo);
    setCargo(u.cargo || '');
    setRol(u.rol || 'VISOR');
    setPerms({
      puede_crear: Boolean(u.puede_crear),
      puede_editar: Boolean(u.puede_editar),
      puede_eliminar: Boolean(u.puede_eliminar),
      puede_computos: Boolean(u.puede_computos),
      puede_exportar: Boolean(u.puede_exportar),
      puede_usuarios: Boolean(u.puede_usuarios),
    });
    setActivo(Boolean(u.activo));
    setStatusMsg(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setStatusMsg(null);

    try {
      const payload = {
        username,
        email,
        password: password || undefined,
        nombre_completo: nombreCompleto,
        cargo,
        rol,
        ...perms,
        activo,
      };

      const url = editingUser ? `/usuarios/${editingUser.id}` : '/usuarios';
      const method = editingUser ? 'PUT' : 'POST';

      const res = await apiFetch(url, {
        method,
        body: JSON.stringify(payload),
      });
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'No se pudo guardar el usuario.');
      }

      setStatusMsg({
        type: 'success',
        text: editingUser
          ? `Permisos de "${data.usuario.username}" actualizados en PostgreSQL.`
          : `Usuario "${data.usuario.username}" creado exitosamente en PostgreSQL.`,
      });

      if (currentUser && data.usuario.id === currentUser.id) {
        onCurrentUserUpdated(data.usuario);
      }

      resetForm();
      fetchUsers();
    } catch (err) {
      setStatusMsg({ type: 'error', text: err.message });
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteUser = async (u) => {
    if (u.username === 'admin' || u.username === 'shamilmoreno') {
      alert('La cuenta de Administrador Principal no puede eliminarse.');
      return;
    }
    if (!window.confirm(`¿Eliminar al usuario "${u.username}" de PostgreSQL?`)) return;

    try {
      const res = await apiFetch(`/usuarios/${u.id}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Error al eliminar');
      setUsers((prev) => prev.filter((item) => item.id !== u.id));
    } catch (err) {
      alert(err.message);
    }
  };

  const PERM_LABELS = [
    { key: 'puede_crear', label: 'Crear Materiales', icon: 'fa-plus-circle text-emerald-600' },
    { key: 'puede_editar', label: 'Editar / Subir Fotos y PDFs', icon: 'fa-pen-to-square text-amber-600' },
    { key: 'puede_eliminar', label: 'Eliminar Materiales', icon: 'fa-trash-can text-rose-600' },
    { key: 'puede_computos', label: 'Armar Cómputos / Requisición', icon: 'fa-clipboard-list text-servimeta-700' },
    { key: 'puede_exportar', label: 'Descargar / Imprimir PDF y Excel', icon: 'fa-file-arrow-down text-zinc-700' },
    { key: 'puede_usuarios', label: 'Administrar Usuarios y Roles', icon: 'fa-user-shield text-servimeta-800' },
  ];

  return (
    <div
      className="fixed inset-0 bg-zinc-950/70 backdrop-blur-sm z-50 flex items-center justify-center p-3 sm:p-5 no-print overflow-y-auto animate-fade-in"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white rounded-2xl max-w-6xl w-full shadow-float border border-zinc-200/80 flex flex-col max-h-[92vh] overflow-hidden animate-scale-in">
        {/* Cabecera */}
        <div className="bg-zinc-950 text-white px-5 sm:px-6 py-4 flex items-center justify-between border-b-2 border-servimeta-800 shrink-0">
          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-servimeta-600 to-servimeta-900 flex items-center justify-center text-white shadow border border-servimeta-400/30 shrink-0">
              <i className="fa-solid fa-users-gear text-base"></i>
            </div>
            <div>
              <h2 className="font-display text-base sm:text-lg font-bold">
                Usuarios, Roles y Permisos (RBAC)
              </h2>
              <p className="text-xs text-zinc-400">
                <strong className="text-servimeta-300">Servimeta C.A.</strong> • Control granular de acceso al catálogo y cómputos
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="text-zinc-400 hover:text-white w-8 h-8 rounded-lg hover:bg-white/10 flex items-center justify-center cursor-pointer transition"
            aria-label="Cerrar modal"
          >
            <i className="fa-solid fa-xmark text-lg"></i>
          </button>
        </div>

        {statusMsg && (
          <div
            className={`px-6 py-2.5 text-xs font-semibold flex items-center justify-between shrink-0 ${
              statusMsg.type === 'success'
                ? 'bg-emerald-50 text-emerald-800 border-b border-emerald-200'
                : 'bg-rose-50 text-rose-800 border-b border-rose-200'
            }`}
          >
            <span>{statusMsg.text}</span>
            <button type="button" onClick={() => setStatusMsg(null)} className="cursor-pointer">
              <i className="fa-solid fa-xmark"></i>
            </button>
          </div>
        )}

        {/* Cuerpo en 2 Columnas */}
        <div className="p-5 sm:p-6 overflow-y-auto grid grid-cols-1 lg:grid-cols-12 gap-6 bg-[#f8f9fb]">
          {/* Columna Izquierda (5 cols) */}
          <form
            onSubmit={handleSubmit}
            className="lg:col-span-5 bg-white p-5 rounded-2xl border border-zinc-200/80 shadow-card space-y-4 h-fit"
          >
            <div className="flex items-center justify-between border-b border-zinc-100 pb-3">
              <h3 className="font-display text-sm font-bold text-zinc-900 flex items-center gap-2">
                <i
                  className={`fa-solid ${
                    editingUser ? 'fa-user-pen text-servimeta-700' : 'fa-user-plus text-emerald-600'
                  }`}
                ></i>
                <span>
                  {editingUser
                    ? `Editando: ${editingUser.username}`
                    : 'Crear Nuevo Usuario'}
                </span>
              </h3>
              {editingUser && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="text-xs text-servimeta-700 hover:underline font-semibold cursor-pointer"
                >
                  + Nuevo
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-zinc-700 mb-1">
                  Usuario (Login) <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="ej. jrodriguez"
                  className="w-full px-3 py-2 bg-zinc-50 focus:bg-white border border-zinc-200 rounded-xl text-xs focus:ring-2 focus:ring-servimeta-600/20 focus:border-servimeta-700 focus:outline-none transition"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-zinc-700 mb-1">
                  {editingUser ? 'Nueva Clave (Opcional)' : 'Contraseña *'}
                </label>
                <input
                  type="password"
                  required={!editingUser}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={editingUser ? 'Dejar vacío para mantener' : '••••••••'}
                  className="w-full px-3 py-2 bg-zinc-50 focus:bg-white border border-zinc-200 rounded-xl text-xs focus:ring-2 focus:ring-servimeta-600/20 focus:border-servimeta-700 focus:outline-none transition"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-[11px] font-bold text-zinc-700 mb-1">
                  Correo Electrónico
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="ej. usuario@servimeta.com"
                  className="w-full px-3 py-2 bg-zinc-50 focus:bg-white border border-zinc-200 rounded-xl text-xs focus:ring-2 focus:ring-servimeta-600/20 focus:border-servimeta-700 focus:outline-none transition"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-[11px] font-bold text-zinc-700 mb-1">
                  Nombre Completo <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={nombreCompleto}
                  onChange={(e) => setNombreCompleto(e.target.value)}
                  placeholder="Ej. Ing. Carlos Pérez"
                  className="w-full px-3 py-2 bg-zinc-50 focus:bg-white border border-zinc-200 rounded-xl text-xs focus:ring-2 focus:ring-servimeta-600/20 focus:border-servimeta-700 focus:outline-none transition"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-zinc-700 mb-1">
                  Cargo / Área
                </label>
                <input
                  type="text"
                  value={cargo}
                  onChange={(e) => setCargo(e.target.value)}
                  placeholder="Mantenimiento de Redes"
                  className="w-full px-3 py-2 bg-zinc-50 focus:bg-white border border-zinc-200 rounded-xl text-xs focus:ring-2 focus:ring-servimeta-600/20 focus:border-servimeta-700 focus:outline-none transition"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-zinc-700 mb-1">
                  Plantilla de Rol
                </label>
                <select
                  value={rol}
                  onChange={(e) => handleSelectRolePreset(e.target.value)}
                  className="w-full px-2.5 py-2 bg-zinc-50 focus:bg-white border border-zinc-200 rounded-xl text-xs font-semibold focus:ring-2 focus:ring-servimeta-600/20 focus:border-servimeta-700 focus:outline-none cursor-pointer transition"
                >
                  {Object.entries(ROLE_PRESETS).map(([key, val]) => (
                    <option key={key} value={key}>
                      {key} — {val.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Matriz de Permisos */}
            <div className="bg-zinc-50/80 p-3.5 rounded-2xl border border-zinc-200/70 space-y-2">
              <div className="text-[11px] font-bold text-zinc-600 uppercase tracking-wider">
                Permisos Específicos:
              </div>
              <div className="grid grid-cols-1 gap-1.5">
                {PERM_LABELS.map((p) => (
                  <label
                    key={p.key}
                    className="flex items-center justify-between px-2.5 py-2 rounded-xl bg-white border border-zinc-200/70 hover:border-zinc-300 cursor-pointer text-xs transition"
                  >
                    <span className="flex items-center gap-2 font-medium text-zinc-800">
                      <i className={`fa-solid ${p.icon} w-4 text-center`}></i>
                      <span>{p.label}</span>
                    </span>
                    <input
                      type="checkbox"
                      checked={Boolean(perms[p.key])}
                      onChange={() => handleTogglePerm(p.key)}
                      className="w-4 h-4 accent-servimeta-800 rounded cursor-pointer"
                    />
                  </label>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between pt-2">
              <label className="flex items-center gap-2 text-xs font-semibold text-zinc-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={activo}
                  onChange={(e) => setActivo(e.target.checked)}
                  className="w-4 h-4 accent-emerald-600 rounded"
                />
                <span>Cuenta Activa</span>
              </label>

              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 bg-servimeta-800 hover:bg-servimeta-700 text-white text-xs font-bold rounded-xl shadow-sm flex items-center gap-1.5 cursor-pointer transition"
              >
                <i className="fa-solid fa-floppy-disk"></i>
                <span>
                  {saving
                    ? 'Guardando...'
                    : editingUser
                    ? 'Actualizar Usuario'
                    : 'Crear Usuario'}
                </span>
              </button>
            </div>
          </form>

          {/* Columna Derecha (7 cols): Lista de Usuarios */}
          <div className="lg:col-span-7 space-y-3">
            <h3 className="font-display text-sm font-bold text-zinc-900">
              Usuarios Registrados ({users.length})
            </h3>

            {loading ? (
              <div className="text-center py-12 text-xs text-zinc-500">
                <i className="fa-solid fa-circle-notch fa-spin text-lg text-servimeta-700 mb-2 block"></i>
                Cargando usuarios...
              </div>
            ) : (
              <div className="space-y-3">
                {users.map((u) => {
                  const preset = ROLE_PRESETS[u.rol] || ROLE_PRESETS.VISOR;
                  return (
                    <div
                      key={u.id}
                      className={`p-4 rounded-2xl border transition bg-white shadow-card flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 ${
                        !u.activo ? 'opacity-60 border-rose-200 bg-rose-50/20' : 'border-zinc-200/80'
                      }`}
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-mono font-bold text-[11px] bg-zinc-900 text-white px-2 py-0.5 rounded-md">
                            @{u.username}
                          </span>
                          <span className="font-display text-sm font-bold text-zinc-900">
                            {u.nombre_completo}
                          </span>
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-md border ${preset.badge}`}
                          >
                            {u.rol}
                          </span>
                          {!u.activo && (
                            <span className="text-[10px] font-bold bg-rose-600 text-white px-2 py-0.5 rounded-md">
                              INACTIVO
                            </span>
                          )}
                        </div>

                        <p className="text-xs text-zinc-500">
                          {u.cargo || 'Sin cargo especificado'}
                          {u.email ? ` • ${u.email}` : ''}
                        </p>

                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {u.puede_crear && (
                            <span className="text-[10px] bg-emerald-50 text-emerald-700 border border-emerald-200/80 px-2 py-0.5 rounded-md font-semibold">
                              ✓ Crear
                            </span>
                          )}
                          {u.puede_editar && (
                            <span className="text-[10px] bg-amber-50 text-amber-700 border border-amber-200/80 px-2 py-0.5 rounded-md font-semibold">
                              ✓ Editar/Fotos
                            </span>
                          )}
                          {u.puede_eliminar && (
                            <span className="text-[10px] bg-rose-50 text-rose-700 border border-rose-200/80 px-2 py-0.5 rounded-md font-semibold">
                              ✓ Eliminar
                            </span>
                          )}
                          {u.puede_computos && (
                            <span className="text-[10px] bg-servimeta-50 text-servimeta-800 border border-servimeta-200/80 px-2 py-0.5 rounded-md font-semibold">
                              ✓ Cómputos
                            </span>
                          )}
                          {u.puede_exportar ? (
                            <span className="text-[10px] bg-zinc-100 text-zinc-800 border border-zinc-200 px-2 py-0.5 rounded-md font-semibold">
                              ✓ PDF/Excel
                            </span>
                          ) : (
                            <span className="text-[10px] bg-zinc-100 text-zinc-600 border border-zinc-200 px-2 py-0.5 rounded-md font-semibold">
                              🔒 Sin Descarga
                            </span>
                          )}
                          {u.puede_usuarios && (
                            <span className="text-[10px] bg-servimeta-100 text-servimeta-900 border border-servimeta-200 px-2 py-0.5 rounded-md font-semibold">
                              ✓ Admin
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleEditClick(u)}
                          className="px-3 py-1.5 bg-servimeta-50 hover:bg-servimeta-100 text-servimeta-800 border border-servimeta-200 text-xs font-semibold rounded-xl flex items-center gap-1.5 cursor-pointer transition"
                        >
                          <i className="fa-solid fa-pen text-[10px]"></i>
                          <span>Permisos</span>
                        </button>
                        {u.username !== 'admin' &&
                          u.username !== 'shamilmoreno' &&
                          u.id !== currentUser?.id && (
                            <button
                              type="button"
                              onClick={() => handleDeleteUser(u)}
                              className="w-8 h-8 bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 text-xs rounded-xl flex items-center justify-center cursor-pointer transition"
                              title="Eliminar usuario"
                            >
                              <i className="fa-solid fa-trash-can"></i>
                            </button>
                          )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
