import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import Sidebar from './components/Sidebar';
import TopBar from './components/TopBar';
import MobileBottomNav from './components/MobileBottomNav';
import DashboardSummary from './components/DashboardSummary';
import SuppliersView from './components/SuppliersView';
import SearchAndFilters from './components/SearchAndFilters';
import CatalogGrid from './components/CatalogGrid';
import CatalogSkeleton from './components/CatalogSkeleton';
import ToastContainer from './components/ToastContainer';
import Pagination from './components/Pagination';
import ImageModal from './components/ImageModal';
import MaterialModal from './components/MaterialModal';
import RequisitionModal, { inferDefaultUnit } from './components/RequisitionModal';
import DatasheetModal from './components/DatasheetModal';
import LoginPage from './components/LoginPage';
import UsersModal from './components/UsersModal';
import FamiliasModal from './components/FamiliasModal';
import AdminToolsModal from './components/AdminToolsModal';
import {
  apiFetch,
  API_BASE,
  AUTH_USER_KEY,
  AUTH_TOKEN_KEY,
} from './utils/api';

const REQ_STORAGE_KEY = 'servimeta_active_requisicion_draft_v2';
const VIEW_MODE_KEY = 'servimeta_catalog_view_mode_v1';
const SIDEBAR_COLLAPSED_KEY = 'servimeta_sidebar_collapsed_v1';
const API_URL = `${API_BASE}/materiales`;

const DEMO_USER = {
  id: 'demo',
  isDemo: true,
  username: 'demo',
  email: 'demo@servimeta.com',
  nombre_completo: 'Visitante (Modo Demo)',
  cargo: 'Vista de Demostración',
  rol: 'DEMO',
  puede_crear: false,
  puede_editar: false,
  puede_eliminar: false,
  puede_computos: false,
  puede_exportar: false,
  puede_usuarios: false,
  activo: true,
};

const DEMO_FALLBACK_FAMILIAS = [
  { id: 1, nombre: 'AISLADORES / Insulators', codigo: 'FAM-AIS', color_badge: 'amber', total_materiales: 2, descripcion: 'Aisladores de porcelana, poliméricos y espigas para líneas aéreas y subestaciones de MT/AT.' },
  { id: 2, nombre: 'CONECTORES / Connectors & Lugs', codigo: 'FAM-CON', color_badge: 'emerald', total_materiales: 1, descripcion: 'Conectores, terminales, grapas y empalmes para conductores de cobre y aluminio.' },
  { id: 3, nombre: 'HERRAJES / Poleline Hardware & Fittings', codigo: 'FAM-HER', color_badge: 'blue', total_materiales: 1, descripcion: 'Abrazaderas, crucetas, pernos, retenidas y herrajes galvanizados para líneas aéreas.' },
];

const DEMO_FALLBACK_MATERIALS = [
  {
    id: 1,
    codigo_sap: '600015 / 10063143',
    codigo_interno: '001-AIS-001',
    title: 'AISLADOR BASE PORCELANA 23,9KV TR-04',
    category: 'AISLADORES / Insulators',
    description: 'Aislador de pedestal / soporte rígido para subestación en porcelana de proceso húmedo esmaltada, clase ANSI TR-04, tensión nominal 23.9 kV, BIL 150 kV.',
    specs: 'Código: 001-AIS-001 | SAP: 600015 / 10063143 | Unidad: pcs / 件/个',
    titulo_en: 'Porcelain Base Station Post Insulator 23.9kV TR-04',
    descripcion_en: 'Station post porcelain insulator, ANSI Class TR-04 / TR-205, nominal voltage 23.9 kV (max 25 kV), 150 kV BIL.',
    titulo_cn: '电站支柱瓷绝缘子（ANSI TR-04 / TR-205 23.9kV-25kV 150kV BIL）',
    descripcion_cn: '电站支柱瓷绝缘子，ANSI Class TR-04 / TR-205，标称电压23.9 kV（最高25 kV），冲击耐受150 kV BIL。',
    unidad_medida: 'pcs',
    unidad_medida_cn: '件/个',
    imagen_url: null,
    dibujo_tecnico_url: null,
    datasheet_url: null,
    en_stock: true,
  },
  {
    id: 2,
    codigo_sap: '14394 / 10149109',
    codigo_interno: '001-AIS-002',
    title: 'AISLADOR CARRETE PORCELANA 600V 53-2',
    category: 'AISLADORES / Insulators',
    description: 'Aislador tipo carrete en porcelana esmaltada marrón, clase ANSI 53-2, tensión nominal hasta 600 V / 1.2 kV.',
    specs: 'Código: 001-AIS-002 | SAP: 14394 / 10149109 | Unidad: pcs / 件/个',
    titulo_en: 'Porcelain Spool Insulator 600V 53-2',
    descripcion_en: 'Spool porcelain insulator, ANSI Class 53-2, rated voltage 600 V / 1.2 kV class, brown glazed wet-process porcelain.',
    titulo_cn: '低压蝶式瓷绝缘子（ANSI 53-2 600V/1.2kV级 棕釉）',
    descripcion_cn: '蝶式/卷轴式瓷绝缘子，ANSI Class 53-2，额定电压600 V / 1.2 kV级。',
    unidad_medida: 'pcs',
    unidad_medida_cn: '件/个',
    imagen_url: null,
    dibujo_tecnico_url: null,
    datasheet_url: null,
    en_stock: true,
  },
];

function cleanQuery(str) {
  return (str || '').toLowerCase().replace(/[^a-z0-9]/g, '');
}

export default function App() {
  // Estado de Autenticación y Rol / Permisos del Usuario
  const [currentUser, setCurrentUser] = useState(() => {
    try {
      const saved = localStorage.getItem(AUTH_USER_KEY);
      if (!saved) return null;
      const parsed = JSON.parse(saved);
      if (parsed && parsed.nombre_completo === 'Shamil MOreno') {
        parsed.nombre_completo = 'Shamil Moreno';
        localStorage.setItem(AUTH_USER_KEY, JSON.stringify(parsed));
      }
      return parsed;
    } catch {
      return null;
    }
  });

  const [materialsData, setMaterialsData] = useState([]);
  const [familias, setFamilias] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [sortBy, setSortBy] = useState('id_asc');
  const [viewMode, setViewMode] = useState(() => {
    try {
      return localStorage.getItem(VIEW_MODE_KEY) || 'grid';
    } catch {
      return 'grid';
    }
  });
  const [itemsPerPage, setItemsPerPage] = useState('48');
  const [currentPage, setCurrentPage] = useState(1);
  const [isPrinting, setIsPrinting] = useState(false);
  const [toasts, setToasts] = useState([]);
  const [activeView, setActiveView] = useState('catalog');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => {
    try {
      return localStorage.getItem(SIDEBAR_COLLAPSED_KEY) === 'true';
    } catch {
      return false;
    }
  });
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const searchInputRef = useRef(null);

  const handleToggleSidebar = useCallback(() => {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(SIDEBAR_COLLAPSED_KEY, String(next));
      } catch {}
      return next;
    });
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addToast = useCallback((message, type = 'info', title = '') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-3), { id, message, type, title }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
  }, []);

  const handleViewModeChange = (mode) => {
    setViewMode(mode);
    try {
      localStorage.setItem(VIEW_MODE_KEY, mode);
    } catch {}
  };

  // Atajo de teclado "/" o Ctrl/Cmd+K para enfocar el buscador rápidamente
  useEffect(() => {
    const handleGlobalKeyDown = (e) => {
      const tag = document.activeElement?.tagName?.toLowerCase();
      const isTyping = tag === 'input' || tag === 'textarea' || tag === 'select';
      if (e.key === '/' && !isTyping) {
        e.preventDefault();
        searchInputRef.current?.focus();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, []);

  // Al imprimir el catálogo (botón o Ctrl+P), renderizar todos los ítems filtrados y no solo la página actual
  useEffect(() => {
    const onBeforePrint = () => setIsPrinting(true);
    const onAfterPrint = () => setIsPrinting(false);
    window.addEventListener('beforeprint', onBeforePrint);
    window.addEventListener('afterprint', onAfterPrint);
    return () => {
      window.removeEventListener('beforeprint', onBeforePrint);
      window.removeEventListener('afterprint', onAfterPrint);
    };
  }, []);

  const handlePrintCatalog = () => {
    setIsPrinting(true);
    setTimeout(() => {
      window.print();
    }, 80);
  };

  const [customImages, setCustomImages] = useState({});

  // Estado de la planilla activa de Cómputos Métricos / Requisición
  const [reqItems, setReqItems] = useState(() => {
    try {
      const storedReq = localStorage.getItem(REQ_STORAGE_KEY);
      return storedReq ? JSON.parse(storedReq) : [];
    } catch {
      return [];
    }
  });
  const [isReqModalOpen, setIsReqModalOpen] = useState(false);

  // Estado para modal de gestión de Usuarios y Roles (RBAC)
  const [isUsersModalOpen, setIsUsersModalOpen] = useState(false);

  // Estado para modal de gestión de Familias de Materiales (CRUD)
  const [isFamiliasModalOpen, setIsFamiliasModalOpen] = useState(false);

  // Estado para modal de Herramientas Avanzadas (Carga Masiva + Auditoría)
  const [adminToolsState, setAdminToolsState] = useState({
    isOpen: false,
    tab: 'bulk',
  });

  // Estado para modal de foto rápida
  const [editingImageItem, setEditingImageItem] = useState(null);

  // Estado para modal de Ficha Técnica Detallada / Datasheet PDF
  const [datasheetItem, setDatasheetItem] = useState(null);

  // Estado para modal CRUD (Crear / Editar material completo)
  const [materialModalState, setMaterialModalState] = useState({
    isOpen: false,
    mode: 'create',
    item: null,
  });

  // Verificar sesión activa contra PostgreSQL al montar (excepto si está en Modo Demo)
  useEffect(() => {
    const token = localStorage.getItem(AUTH_TOKEN_KEY);
    if (!token || currentUser?.isDemo) return;

    apiFetch('/auth/me')
      .then(async (res) => {
        if (!res.ok) {
          handleLogout();
          return;
        }
        const data = await res.json();
        if (data.user) {
          setCurrentUser(data.user);
          localStorage.setItem(AUTH_USER_KEY, JSON.stringify(data.user));
        }
      })
      .catch(() => {});
  }, []);

  const handleLoginSuccess = (user, token) => {
    setCurrentUser(user);
    localStorage.setItem(AUTH_USER_KEY, JSON.stringify(user));
    localStorage.setItem(AUTH_TOKEN_KEY, token);
  };

  const handleEnterDemo = () => {
    setCurrentUser(DEMO_USER);
    localStorage.setItem(AUTH_USER_KEY, JSON.stringify(DEMO_USER));
    localStorage.removeItem(AUTH_TOKEN_KEY);
  };

  const handleLogout = () => {
    setCurrentUser(null);
    localStorage.removeItem(AUTH_USER_KEY);
    localStorage.removeItem(AUTH_TOKEN_KEY);
  };

  // Persistir borrador de cómputos en localStorage
  useEffect(() => {
    try {
      localStorage.setItem(REQ_STORAGE_KEY, JSON.stringify(reqItems));
    } catch {}
  }, [reqItems]);

  // Mapa rápido por ID de material para saber si está en la requisición actual
  const reqItemsMap = useMemo(() => {
    const map = {};
    for (const r of reqItems) {
      map[r.material_id || r.id] = r;
    }
    return map;
  }, [reqItems]);

  // Mapa rápido de imágenes referenciales por ID de material (respaldo para borradores previos)
  const materialsImageMap = useMemo(() => {
    const map = {};
    for (const m of materialsData) {
      const img = m.imagen_url || customImages[m.title] || null;
      if (img) {
        map[m.id] = img;
      }
    }
    return map;
  }, [materialsData, customImages]);

  // Cargar lista de Familias desde PostgreSQL (con respaldo automático en Modo Demo)
  const fetchFamilias = async () => {
    try {
      const res = await fetch(`${API_BASE}/familias`);
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data)) {
          setFamilias(data);
          return;
        }
      }
      if (currentUser?.isDemo) {
        setFamilias(DEMO_FALLBACK_FAMILIAS);
      }
    } catch (e) {
      console.error('Error cargando familias desde PostgreSQL:', e);
      if (currentUser?.isDemo) {
        setFamilias(DEMO_FALLBACK_FAMILIAS);
      }
    }
  };

  // Fetch al backend (PostgreSQL - db_catalogo) al montar la aplicación
  const fetchMateriales = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await fetch(API_URL);
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.details || data.error || `Error HTTP: ${response.status}`);
      }

      const dbImages = {};
      const mapped = data.map((item, idx) => {
        const title = item.titulo || item.t;
        if (item.imagen_url) {
          dbImages[title] = item.imagen_url;
        }
        return {
          id: item.id || idx + 1,
          codigo_sap: item.codigo_sap || null,
          codigo_interno: item.codigo_interno || null,
          title,
          category: item.categoria || item.c,
          description: item.descripcion || item.d,
          specs: item.especificaciones || item.s,
          titulo_en: item.titulo_en || null,
          descripcion_en: item.descripcion_en || null,
          titulo_cn: item.titulo_cn || null,
          descripcion_cn: item.descripcion_cn || null,
          unidad_medida: item.unidad_medida || null,
          unidad_medida_cn: item.unidad_medida_cn || null,
          imagen_url: item.imagen_url || null,
          dibujo_tecnico_url: item.dibujo_tecnico_url || null,
          datasheet_url: item.datasheet_url || null,
          norma_tecnica: item.norma_tecnica || null,
          nivel_tension: item.nivel_tension || null,
          material_base: item.material_base || null,
          proveedor_nombre: item.proveedor_nombre || null,
          proveedor_contacto: item.proveedor_contacto || null,
          proveedor_url: item.proveedor_url || null,
          precio_referencia: item.precio_referencia ?? null,
          en_stock: item.en_stock ?? true,
        };
      });

      setMaterialsData(mapped);
      // Mantener el mapa de imágenes solo en memoria (PostgreSQL es la fuente de verdad)
      setCustomImages(dbImages);
    } catch (err) {
      console.error('Error cargando materiales desde la API PostgreSQL:', err);
      if (currentUser?.isDemo) {
        setMaterialsData(DEMO_FALLBACK_MATERIALS);
        setError(null);
      } else {
        setError(
          err.message ||
            'No se pudo conectar con el servidor Backend (PostgreSQL) en http://localhost:3000/api/materiales.'
        );
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!currentUser) return;
    fetchMateriales();
    fetchFamilias();
  }, [currentUser?.id]);

  // Mapa rápido de colores de familias para las etiquetas del catálogo
  const familiasColorMap = useMemo(() => {
    const map = {};
    for (const f of familias) {
      if (f && f.nombre && f.color_badge) {
        map[f.nombre] = f.color_badge;
      }
    }
    return map;
  }, [familias]);

  // Contadores rápidos para los filtros de estado y auditoría
  const filterCounts = useMemo(() => {
    let inStock = 0;
    let outOfStock = 0;
    let withPhoto = 0;
    let withoutPhoto = 0;
    let withDrawing = 0;
    let withoutDrawing = 0;
    let withPdf = 0;
    let withoutPrice = 0;
    let withoutSupplier = 0;

    for (const item of materialsData) {
      if (item.en_stock !== false) inStock++;
      else outOfStock++;

      const hasImg = Boolean(item.imagen_url || customImages[item.title]);
      if (hasImg) withPhoto++;
      else withoutPhoto++;

      if (item.dibujo_tecnico_url) withDrawing++;
      else withoutDrawing++;

      if (item.datasheet_url) withPdf++;

      if (!(item.precio_referencia != null && Number(item.precio_referencia) > 0)) {
        withoutPrice++;
      }

      if (!item.proveedor_nombre || !item.proveedor_nombre.trim()) {
        withoutSupplier++;
      }
    }

    return {
      inStock,
      outOfStock,
      withPhoto,
      withoutPhoto,
      withDrawing,
      withoutDrawing,
      withPdf,
      withoutPrice,
      withoutSupplier,
    };
  }, [materialsData, customImages]);

  // Filtrado por texto (ES / EN / CN / SAP / Código Interno), categoría y estado + ordenamiento
  const filteredData = useMemo(() => {
    const searchRaw = (searchQuery || '').trim().toLowerCase();
    const searchClean = cleanQuery(searchQuery);
    const filtered = materialsData.filter((item) => {
      let matchesSearch = true;
      if (searchRaw) {
        const haystack = `${item.id} ${item.codigo_interno || ''} ${item.codigo_sap || ''} ${item.title || ''} ${item.titulo_en || ''} ${item.titulo_cn || ''} ${item.category || ''} ${item.description || ''} ${item.descripcion_en || ''} ${item.descripcion_cn || ''} ${item.specs || ''} ${item.proveedor_nombre || ''}`;
        matchesSearch =
          haystack.toLowerCase().includes(searchRaw) ||
          (searchClean.length > 0 && cleanQuery(haystack).includes(searchClean));
      }
      const matchesCategory =
        selectedCategory === 'ALL' || item.category === selectedCategory;

      let matchesStatus = true;
      const hasImg = Boolean(item.imagen_url || customImages[item.title]);
      if (statusFilter === 'IN_STOCK') matchesStatus = item.en_stock !== false;
      else if (statusFilter === 'OUT_OF_STOCK') matchesStatus = item.en_stock === false;
      else if (statusFilter === 'WITH_PHOTO') matchesStatus = hasImg;
      else if (statusFilter === 'WITHOUT_PHOTO') matchesStatus = !hasImg;
      else if (statusFilter === 'WITH_DRAWING') matchesStatus = Boolean(item.dibujo_tecnico_url);
      else if (statusFilter === 'WITHOUT_DRAWING') matchesStatus = !item.dibujo_tecnico_url;
      else if (statusFilter === 'WITH_PDF') matchesStatus = Boolean(item.datasheet_url);
      else if (statusFilter === 'WITHOUT_PRICE') {
        matchesStatus = !(item.precio_referencia != null && Number(item.precio_referencia) > 0);
      } else if (statusFilter === 'WITHOUT_SUPPLIER') {
        matchesStatus = !item.proveedor_nombre || !item.proveedor_nombre.trim();
      }

      return matchesSearch && matchesCategory && matchesStatus;
    });

    if (sortBy === 'id_asc') {
      return [...filtered].sort((a, b) => Number(a.id) - Number(b.id));
    }
    if (sortBy === 'code_asc') {
      return [...filtered].sort((a, b) =>
        (a.codigo_interno || '\uffff').localeCompare(b.codigo_interno || '\uffff', 'es')
      );
    }
    if (sortBy === 'sap_asc') {
      return [...filtered].sort((a, b) =>
        (a.codigo_sap || '\uffff').localeCompare(b.codigo_sap || '\uffff', 'es')
      );
    }
    if (sortBy === 'title_asc') {
      return [...filtered].sort((a, b) =>
        (a.title || '').localeCompare(b.title || '', 'es')
      );
    }
    if (sortBy === 'price_asc') {
      return [...filtered].sort((a, b) => {
        const pa = a.precio_referencia != null ? Number(a.precio_referencia) : Infinity;
        const pb = b.precio_referencia != null ? Number(b.precio_referencia) : Infinity;
        return pa - pb;
      });
    }
    if (sortBy === 'price_desc') {
      return [...filtered].sort((a, b) => {
        const pa = a.precio_referencia != null ? Number(a.precio_referencia) : -1;
        const pb = b.precio_referencia != null ? Number(b.precio_referencia) : -1;
        return pb - pa;
      });
    }
    if (sortBy === 'stock_first') {
      return [...filtered].sort(
        (a, b) => Number(b.en_stock !== false) - Number(a.en_stock !== false)
      );
    }
    return filtered;
  }, [materialsData, searchQuery, selectedCategory, statusFilter, sortBy, customImages]);

  // Cálculo de paginación
  const totalItems = filteredData.length;
  const effectiveLimit =
    itemsPerPage === 'ALL'
      ? Math.max(totalItems, 1)
      : parseInt(itemsPerPage, 10);
  const totalPages = Math.ceil(totalItems / effectiveLimit) || 1;
  const safeCurrentPage = Math.min(currentPage, totalPages);

  const startIndex = (safeCurrentPage - 1) * effectiveLimit;
  const endIndex = Math.min(startIndex + effectiveLimit, totalItems);
  const pageItems = filteredData.slice(startIndex, endIndex);

  const handleSearchChange = (value) => {
    setSearchQuery(value);
    setCurrentPage(1);
    if (value && activeView !== 'catalog') {
      setActiveView('catalog');
    }
  };

  const handleNavigateToCatalog = ({ category, status, query } = {}) => {
    if (category !== undefined) setSelectedCategory(category);
    if (status !== undefined) setStatusFilter(status);
    if (query !== undefined) setSearchQuery(query);
    setCurrentPage(1);
    setActiveView('catalog');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleTriggerMobileSearch = () => {
    if (activeView !== 'catalog') {
      setActiveView('catalog');
    }
    setMobileSearchOpen(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setTimeout(() => {
      searchInputRef.current?.focus();
    }, 60);
  };

  const handleCategoryChange = (value) => {
    setSelectedCategory(value);
    setCurrentPage(1);
  };

  const handleStatusFilterChange = (value) => {
    setStatusFilter(value);
    setCurrentPage(1);
  };

  const handleLimitChange = (value) => {
    setItemsPerPage(value);
    setCurrentPage(1);
  };

  const persistCustomImages = (updatedImages) => {
    setCustomImages(updatedImages);
  };

  // --- OPERACIONES DE CÓMPUTOS MÉTRICOS / REQUISICIÓN ---
  const handleAddToReq = (item) => {
    if (!currentUser?.puede_computos) return;
    const itemImage = item.imagen_url || customImages[item.title] || null;
    setReqItems((prev) => {
      const exists = prev.find((r) => (r.material_id || r.id) === item.id);
      if (exists) {
        return prev.map((r) =>
          (r.material_id || r.id) === item.id
            ? {
                ...r,
                cantidad: Number(r.cantidad) + 1,
                imagen_url: r.imagen_url || itemImage,
                codigo_interno: r.codigo_interno || item.codigo_interno || null,
                codigo_sap: r.codigo_sap || item.codigo_sap || null,
                titulo_en: r.titulo_en || item.titulo_en || null,
                titulo_cn: r.titulo_cn || item.titulo_cn || null,
                unidad_medida_cn: r.unidad_medida_cn || item.unidad_medida_cn || null,
              }
            : r
        );
      }
      return [
        ...prev,
        {
          material_id: item.id,
          id: item.id,
          codigo_interno: item.codigo_interno || null,
          codigo_sap: item.codigo_sap || null,
          title: item.title,
          titulo_en: item.titulo_en || null,
          titulo_cn: item.titulo_cn || null,
          category: item.category,
          unidad: inferDefaultUnit(item),
          unidad_medida_cn: item.unidad_medida_cn || null,
          cantidad: 1,
          precio_referencia: item.precio_referencia ?? null,
          imagen_url: itemImage,
          nota_tecnica: '',
        },
      ];
    });
    addToast(item.title, 'success', 'Agregado a Cómputos');
  };

  const handleUpdateReqQty = (materialId, newQty) => {
    if (newQty <= 0) {
      setReqItems((prev) =>
        prev.filter((r) => (r.material_id || r.id) !== materialId)
      );
    } else {
      setReqItems((prev) =>
        prev.map((r) =>
          (r.material_id || r.id) === materialId
            ? { ...r, cantidad: Number(newQty) }
            : r
        )
      );
    }
  };

  const handleUpdateReqItem = (materialId, patch) => {
    setReqItems((prev) =>
      prev.map((r) =>
        (r.material_id || r.id) === materialId ? { ...r, ...patch } : r
      )
    );
  };

  const handleRemoveReqItem = (materialId) => {
    setReqItems((prev) =>
      prev.filter((r) => (r.material_id || r.id) !== materialId)
    );
  };

  const handleClearReq = () => {
    if (window.confirm('¿Vaciar todos los ítems de la planilla de cómputos actual?')) {
      setReqItems([]);
    }
  };

  // --- OPERACIONES CRUD CON POSTGRESQL ---

  const handleSaveMaterialModal = async (formData) => {
    if (materialModalState.mode === 'create') {
      const res = await apiFetch('/materiales', {
        method: 'POST',
        body: JSON.stringify(formData),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.details || data.error || 'No se pudo crear el material.');
      }

      const created = data.material;
      const newItem = {
        id: created.id,
        codigo_sap: created.codigo_sap || null,
        codigo_interno: created.codigo_interno || null,
        title: created.titulo || created.t,
        category: created.categoria || created.c,
        description: created.descripcion || created.d,
        specs: created.especificaciones || created.s,
        titulo_en: created.titulo_en || null,
        descripcion_en: created.descripcion_en || null,
        titulo_cn: created.titulo_cn || null,
        descripcion_cn: created.descripcion_cn || null,
        unidad_medida: created.unidad_medida || null,
        unidad_medida_cn: created.unidad_medida_cn || null,
        imagen_url: created.imagen_url || null,
        dibujo_tecnico_url: created.dibujo_tecnico_url || null,
        datasheet_url: created.datasheet_url || null,
        norma_tecnica: created.norma_tecnica || null,
        nivel_tension: created.nivel_tension || null,
        material_base: created.material_base || null,
        proveedor_nombre: created.proveedor_nombre || null,
        proveedor_contacto: created.proveedor_contacto || null,
        proveedor_url: created.proveedor_url || null,
        precio_referencia: created.precio_referencia ?? null,
        en_stock: created.en_stock ?? true,
      };

      setMaterialsData((prev) => [newItem, ...prev]);
      if (newItem.imagen_url) {
        persistCustomImages({ ...customImages, [newItem.title]: newItem.imagen_url });
      }
      setMaterialModalState({ isOpen: false, mode: 'create', item: null });
      setCurrentPage(1);
      fetchFamilias();
      addToast(newItem.title, 'success', 'Material registrado');
    } else {
      const res = await apiFetch(`/materiales/${formData.id}`, {
        method: 'PUT',
        body: JSON.stringify(formData),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.details || data.error || 'No se pudo actualizar el material.');
      }

      const updated = data.material;
      const updatedItem = {
        id: updated.id,
        codigo_sap: updated.codigo_sap || null,
        codigo_interno: updated.codigo_interno || null,
        title: updated.titulo || updated.t,
        category: updated.categoria || updated.c,
        description: updated.descripcion || updated.d,
        specs: updated.especificaciones || updated.s,
        titulo_en: updated.titulo_en || null,
        descripcion_en: updated.descripcion_en || null,
        titulo_cn: updated.titulo_cn || null,
        descripcion_cn: updated.descripcion_cn || null,
        unidad_medida: updated.unidad_medida || null,
        unidad_medida_cn: updated.unidad_medida_cn || null,
        imagen_url: updated.imagen_url || null,
        dibujo_tecnico_url: updated.dibujo_tecnico_url || null,
        datasheet_url: updated.datasheet_url || null,
        norma_tecnica: updated.norma_tecnica || null,
        nivel_tension: updated.nivel_tension || null,
        material_base: updated.material_base || null,
        proveedor_nombre: updated.proveedor_nombre || null,
        proveedor_contacto: updated.proveedor_contacto || null,
        proveedor_url: updated.proveedor_url || null,
        precio_referencia: updated.precio_referencia ?? null,
        en_stock: updated.en_stock ?? true,
      };

      setMaterialsData((prev) =>
        prev.map((m) => (m.id === updatedItem.id ? updatedItem : m))
      );

      const nextCustomImages = { ...customImages };
      if (updatedItem.imagen_url) {
        nextCustomImages[updatedItem.title] = updatedItem.imagen_url;
      } else {
        delete nextCustomImages[updatedItem.title];
      }
      persistCustomImages(nextCustomImages);
      setMaterialModalState({ isOpen: false, mode: 'create', item: null });
      fetchFamilias();
      addToast(updatedItem.title, 'success', 'Material actualizado');
    }
  };

  const handleDeleteMaterial = async (item) => {
    if (!currentUser?.puede_eliminar) return;
    if (
      !window.confirm(
        `¿Estás seguro de eliminar el material #${item.id} ("${item.title}") de PostgreSQL?`
      )
    ) {
      return;
    }

    try {
      const res = await apiFetch(`/materiales/${item.id}`, {
        method: 'DELETE',
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.details || data.error || 'No se pudo eliminar.');
      }

      setMaterialsData((prev) => prev.filter((m) => m.id !== item.id));
      fetchFamilias();
      addToast(item.title, 'info', 'Material eliminado');
    } catch (err) {
      addToast(err.message, 'error', 'Error al eliminar');
    }
  };

  const handleToggleStock = async (item) => {
    if (!currentUser?.puede_editar) return;
    const nextStock = !(item.en_stock !== false);
    try {
      const res = await apiFetch(`/materiales/${item.id}/stock`, {
        method: 'PATCH',
        body: JSON.stringify({ en_stock: nextStock }),
      });
      if (res.ok) {
        setMaterialsData((prev) =>
          prev.map((m) =>
            m.id === item.id ? { ...m, en_stock: nextStock } : m
          )
        );
        addToast(
          `${item.title} marcado como ${nextStock ? 'En Stock' : 'Agotado'}`,
          nextStock ? 'success' : 'info',
          'Disponibilidad actualizada'
        );
      }
    } catch (err) {
      console.error('Error al cambiar estado de stock:', err);
      addToast('No se pudo actualizar el estado de stock.', 'error', 'Error');
    }
  };

  const handleSaveCustomImage = async (item, url) => {
    if (!item || !currentUser?.puede_editar) return;
    const cleanUrl = url && url.trim() !== '' ? url.trim() : null;

    try {
      const res = await apiFetch(`/materiales/${item.id}/imagen`, {
        method: 'PUT',
        body: JSON.stringify({ imagen_url: cleanUrl }),
      });

      if (res.ok) {
        setMaterialsData((prev) =>
          prev.map((m) =>
            m.id === item.id ? { ...m, imagen_url: cleanUrl } : m
          )
        );
      }
    } catch (e) {
      console.error('Error sincronizando imagen con PostgreSQL:', e);
    }

    const updated = { ...customImages };
    if (cleanUrl) {
      updated[item.title] = cleanUrl;
    } else {
      delete updated[item.title];
    }
    persistCustomImages(updated);
    setEditingImageItem(null);
  };

  const handleClearCustomImage = async (item) => {
    if (!item) return;
    await handleSaveCustomImage(item, null);
  };

  const handleDrawingUpdated = (materialId, newDrawingUrl) => {
    setMaterialsData((prev) =>
      prev.map((m) =>
        m.id === materialId ? { ...m, dibujo_tecnico_url: newDrawingUrl } : m
      )
    );
    setDatasheetItem((prev) =>
      prev && prev.id === materialId
        ? { ...prev, dibujo_tecnico_url: newDrawingUrl }
        : prev
    );
    setEditingImageItem((prev) =>
      prev && prev.id === materialId
        ? { ...prev, dibujo_tecnico_url: newDrawingUrl }
        : prev
    );
  };

  const handleSaveDrawing = async (item, url) => {
    if (!item || !currentUser?.puede_editar) return;
    const cleanUrl = url && url.trim() !== '' ? url.trim() : null;

    try {
      const res = await apiFetch(`/materiales/${item.id}/dibujo`, {
        method: 'PUT',
        body: JSON.stringify({ dibujo_tecnico_url: cleanUrl }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || 'No se pudo guardar el dibujo técnico.');
      }

      handleDrawingUpdated(item.id, cleanUrl);
      addToast(
        item.title,
        'success',
        cleanUrl ? 'Dibujo técnico guardado' : 'Dibujo técnico eliminado'
      );
      setEditingImageItem(null);
    } catch (e) {
      console.error('Error sincronizando dibujo técnico con PostgreSQL:', e);
      addToast(e.message || 'No se pudo guardar el dibujo técnico.', 'error', 'Error');
    }
  };

  const handleClearDrawing = async (item) => {
    if (!item) return;
    await handleSaveDrawing(item, null);
  };

  const handleDatasheetUpdated = (materialId, newDatasheetUrl) => {
    setMaterialsData((prev) =>
      prev.map((m) =>
        m.id === materialId ? { ...m, datasheet_url: newDatasheetUrl } : m
      )
    );
    setDatasheetItem((prev) =>
      prev && prev.id === materialId
        ? { ...prev, datasheet_url: newDatasheetUrl }
        : prev
    );
  };

  // Si no ha iniciado sesión, mostrar pantalla de Login con identidad Servimeta C.A.
  if (!currentUser) {
    return (
      <LoginPage
        onLoginSuccess={handleLoginSuccess}
        onEnterDemo={handleEnterDemo}
        apiBaseUrl={API_BASE}
      />
    );
  }

  const printDate = new Date().toLocaleDateString('es-ES', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  const hasActiveFilters =
    Boolean(searchQuery) || selectedCategory !== 'ALL' || statusFilter !== 'ALL';

  const reqEstimatedUsd = reqItems.reduce(
    (acc, it) => acc + (Number(it.cantidad) || 0) * (Number(it.precio_referencia) || 0),
    0
  );

  return (
    <div className="bg-[#f6f7f9] min-h-screen text-zinc-900 flex">
      {/* Sidebar lateral colapsable (Desktop/Tablet) + Drawer deslizable (Móvil) */}
      <Sidebar
        activeView={activeView}
        onSelectView={(view) => {
          setActiveView(view);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        collapsed={sidebarCollapsed}
        onToggleCollapse={handleToggleSidebar}
        mobileOpen={mobileDrawerOpen}
        onCloseMobile={() => setMobileDrawerOpen(false)}
        currentUser={currentUser}
        totalCount={materialsData.length}
        familiasCount={familias.length || 17}
        reqCount={reqItems.length}
        onOpenCreateModal={() =>
          setMaterialModalState({ isOpen: true, mode: 'create', item: null })
        }
        onOpenFamiliasModal={() => setIsFamiliasModalOpen(true)}
        onOpenRequisitionModal={() => setIsReqModalOpen(true)}
        onOpenUsersModal={() => setIsUsersModalOpen(true)}
        onPrintCatalog={handlePrintCatalog}
        onLogout={handleLogout}
      />

      {/* Columna principal (min-w-0 evita desbordamiento con tablas anchas) */}
      <div className="flex-1 flex flex-col min-w-0 pb-16 md:pb-0">
        <TopBar
          activeView={activeView}
          sidebarCollapsed={sidebarCollapsed}
          onToggleSidebar={handleToggleSidebar}
          onOpenMobileDrawer={() => setMobileDrawerOpen(true)}
          searchQuery={searchQuery}
          onSearchChange={handleSearchChange}
          searchInputRef={searchInputRef}
          mobileSearchOpen={mobileSearchOpen}
          onToggleMobileSearch={() => setMobileSearchOpen((prev) => !prev)}
          totalCount={materialsData.length}
          familiasCount={familias.length || 17}
          reqCount={reqItems.length}
          currentUser={currentUser}
          onLogout={handleLogout}
          onOpenUsersModal={() => setIsUsersModalOpen(true)}
          onOpenFamiliasModal={() => setIsFamiliasModalOpen(true)}
          onOpenCreateModal={() =>
            setMaterialModalState({ isOpen: true, mode: 'create', item: null })
          }
          onOpenRequisitionModal={() => setIsReqModalOpen(true)}
          onPrintCatalog={handlePrintCatalog}
        />

        {/* Banner informativo cuando se está navegando en Modo Demo Simple sin loguearse */}
        {currentUser.isDemo && (
          <div className="bg-zinc-900 text-amber-100 border-b border-amber-500/30 px-4 py-2 text-xs no-print">
            <div className="max-w-[1600px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 text-center sm:text-left">
                <span className="bg-amber-400 text-zinc-950 font-extrabold px-2 py-0.5 rounded-md text-[10px] uppercase tracking-wider shrink-0">
                  Modo Demo
                </span>
                <span className="text-zinc-300">
                  Vista de consulta rápida sin sesión. Inicia sesión para crear, editar o gestionar cómputos.
                </span>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="bg-amber-400 hover:bg-amber-300 text-zinc-950 font-bold px-3 py-1 rounded-lg text-[11px] transition flex items-center gap-1.5 shrink-0 cursor-pointer shadow-sm"
              >
                <i className="fa-solid fa-right-to-bracket"></i>
                <span>Iniciar Sesión</span>
              </button>
            </div>
          </div>
        )}

        {/* Si el usuario NO tiene permiso de exportar (ej. rol VISOR o DEMO) e intenta usar Ctrl+P, ocultar el catálogo en impresión */}
        {!currentUser.puede_exportar && (
          <style>{`
            @media print {
              main { display: none !important; }
              body::before {
                content: "DESCARGA E IMPRESIÓN DESHABILITADA PARA EL PERFIL DE SOLO LECTURA (VISOR / DEMO) — SERVIMETA C.A.";
                display: block;
                padding: 40px;
                text-align: center;
                font-weight: bold;
                font-size: 18px;
                border: 2px solid #601717;
                margin: 40px;
              }
            }
          `}</style>
        )}

        <main className="w-full max-w-[1600px] mx-auto px-3 sm:px-5 lg:px-6 py-5 flex-grow container-print">
          {/* Cabecera para impresión PDF con Identidad Corporativa Servimeta C.A. */}
          <div className="hidden header-print">
            <div className="flex justify-between items-center pb-3">
              <div className="flex items-center gap-4">
                <div>
                  <h1 className="text-xl font-extrabold text-zinc-950 uppercase tracking-tight">
                    CATÁLOGO TÉCNICO COMERCIAL DE MATERIALES ELÉCTRICOS
                  </h1>
                  <p className="text-xs text-zinc-600 font-medium">
                    <strong>Servimeta C.A.</strong> (RIF: J-30786992-5) • Inventario Oficial ({materialsData.length} Ítems) • Emitido por: {currentUser.nombre_completo}
                  </p>
                </div>
              </div>
              <div className="text-right text-xs text-zinc-600">
                <p>
                  Fecha: <span className="font-semibold">{printDate}</span>
                </p>
                <p className="font-bold text-servimeta-800">
                  Total ítems listados: <span>{totalItems}</span>
                </p>
              </div>
            </div>
          </div>

          {activeView === 'dashboard' && !isPrinting ? (
            <DashboardSummary
              materials={materialsData}
              familias={familias}
              filterCounts={filterCounts}
              reqItems={reqItems}
              onNavigateToCatalog={handleNavigateToCatalog}
              onOpenCreateModal={() =>
                setMaterialModalState({ isOpen: true, mode: 'create', item: null })
              }
              onOpenRequisitionModal={() => setIsReqModalOpen(true)}
              onOpenAdminTools={(tab = 'bulk') =>
                setAdminToolsState({ isOpen: true, tab })
              }
              canCreate={Boolean(currentUser?.puede_crear)}
              canEdit={Boolean(currentUser?.puede_editar)}
              canAudit={Boolean(
                currentUser?.puede_usuarios || currentUser?.rol === 'ADMIN'
              )}
              canComputos={Boolean(currentUser?.puede_computos)}
            />
          ) : activeView === 'proveedores' && !isPrinting ? (
            <SuppliersView
              materials={materialsData}
              onFilterBySupplier={(supplierName) =>
                handleNavigateToCatalog({
                  query: supplierName,
                  category: 'ALL',
                  status: 'ALL',
                })
              }
            />
          ) : (
            <>
              <SearchAndFilters
                searchQuery={searchQuery}
                onSearchChange={handleSearchChange}
                selectedCategory={selectedCategory}
                onCategoryChange={handleCategoryChange}
                statusFilter={statusFilter}
                onStatusFilterChange={handleStatusFilterChange}
                sortBy={sortBy}
                onSortChange={(val) => {
                  setSortBy(val);
                  setCurrentPage(1);
                }}
                viewMode={viewMode}
                onViewModeChange={handleViewModeChange}
                itemsPerPage={itemsPerPage}
                onLimitChange={handleLimitChange}
                totalItemsCount={materialsData.length}
                filterCounts={filterCounts}
                familias={familias}
                onOpenFamiliasModal={() => setIsFamiliasModalOpen(true)}
              />

              {loading ? (
                <CatalogSkeleton viewMode={viewMode} count={8} />
              ) : error ? (
                <div className="text-center py-16 bg-white rounded-2xl border border-rose-200 shadow-card p-6">
                  <div className="w-14 h-14 bg-rose-50 text-rose-600 border border-rose-100 rounded-2xl flex items-center justify-center mx-auto mb-3">
                    <i className="fa-solid fa-triangle-exclamation text-2xl"></i>
                  </div>
                  <h3 className="font-display text-base font-bold text-zinc-900 mb-1">
                    Error de Conexión con el Backend / PostgreSQL
                  </h3>
                  <p className="text-xs text-rose-700 max-w-lg mx-auto mb-4">{error}</p>
                  <button
                    type="button"
                    onClick={fetchMateriales}
                    className="px-4 py-2 bg-zinc-900 hover:bg-zinc-800 text-white text-xs font-semibold rounded-xl transition cursor-pointer inline-flex items-center gap-2"
                  >
                    <i className="fa-solid fa-rotate-right"></i>
                    <span>Reintentar conexión</span>
                  </button>
                </div>
              ) : (
                <>
                  <Pagination
                    position="top"
                    currentPage={safeCurrentPage}
                    totalPages={totalPages}
                    startIndex={startIndex}
                    endIndex={endIndex}
                    totalItems={totalItems}
                    onPageChange={setCurrentPage}
                  />

                  <CatalogGrid
                    items={isPrinting ? filteredData : pageItems}
                    customImages={customImages}
                    familiasColorMap={familiasColorMap}
                    currentUser={currentUser}
                    reqItemsMap={reqItemsMap}
                    viewMode={isPrinting ? 'grid' : viewMode}
                    hasActiveFilters={hasActiveFilters}
                    onResetFilters={() => {
                      setSearchQuery('');
                      setSelectedCategory('ALL');
                      setStatusFilter('ALL');
                      setCurrentPage(1);
                    }}
                    onAddToReq={handleAddToReq}
                    onUpdateReqQty={handleUpdateReqQty}
                    onOpenImageModal={(item) => setEditingImageItem(item)}
                    onOpenDatasheet={(item) => setDatasheetItem(item)}
                    onEditMaterial={(item) =>
                      setMaterialModalState({ isOpen: true, mode: 'edit', item })
                    }
                    onDeleteMaterial={handleDeleteMaterial}
                    onToggleStock={handleToggleStock}
                  />

                  <Pagination
                    position="bottom"
                    currentPage={safeCurrentPage}
                    totalPages={totalPages}
                    startIndex={startIndex}
                    endIndex={endIndex}
                    totalItems={totalItems}
                    onPageChange={setCurrentPage}
                  />
                </>
              )}
            </>
          )}
        </main>

        {/* Pie de Página Corporativo Servimeta C.A. */}
        <footer className="bg-zinc-950 text-zinc-400 border-t border-zinc-800/90 py-5 px-4 sm:px-6 lg:px-8 mt-8 no-print">
          <div className="max-w-[1600px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-3">
              <span className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-servimeta-600"></span>
                <strong className="text-white font-display">Servimeta C.A.</strong>
                <span className="text-zinc-600">•</span>
                <span className="font-mono text-[11px] text-zinc-400">RIF: J-30786992-5</span>
              </span>
            </div>
            <div className="text-zinc-500 text-center sm:text-right text-[11px]">
              Catálogo Técnico Comercial de Materiales Eléctricos • Gestión de Inventario y Cómputos Métricos
            </div>
          </div>
        </footer>
      </div>

      {/* Dock flotante rápido de Cómputos Métricos cuando hay ítems activos */}
      {currentUser?.puede_computos && reqItems.length > 0 && !isReqModalOpen && (
        <div className="fixed bottom-20 md:bottom-5 right-4 md:right-5 z-30 no-print animate-slide-up">
          <button
            type="button"
            onClick={() => setIsReqModalOpen(true)}
            className="bg-zinc-950/95 hover:bg-servimeta-900 text-white border border-servimeta-500/40 rounded-2xl shadow-float backdrop-blur-md px-4 py-2.5 flex items-center gap-3 cursor-pointer transition-all hover:-translate-y-0.5"
          >
            <div className="w-8 h-8 rounded-xl bg-servimeta-700 flex items-center justify-center relative">
              <i className="fa-solid fa-clipboard-list text-xs"></i>
              <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-amber-400 ring-2 ring-zinc-950" />
            </div>
            <div className="text-left leading-tight">
              <div className="text-xs font-bold flex items-center gap-1.5 tabular-nums">
                <span>Planilla de Cómputos</span>
                <span className="bg-amber-400 text-zinc-950 px-1.5 py-0.2 rounded-md text-[10px] font-mono font-extrabold">
                  {reqItems.length}
                </span>
              </div>
              <div className="text-[10px] text-zinc-400 font-mono tabular-nums">
                {reqEstimatedUsd > 0
                  ? `Ref. $${reqEstimatedUsd.toFixed(2)} USD`
                  : 'Clic para gestionar'}
              </div>
            </div>
            <i className="fa-solid fa-chevron-right text-[10px] text-zinc-400 ml-1"></i>
          </button>
        </div>
      )}

      {/* Barra de navegación inferior móvil */}
      <MobileBottomNav
        activeView={activeView}
        onSelectCatalog={() => {
          setActiveView('catalog');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onTriggerSearch={handleTriggerMobileSearch}
        onOpenCreateModal={() =>
          setMaterialModalState({ isOpen: true, mode: 'create', item: null })
        }
        onOpenRequisitionModal={() => setIsReqModalOpen(true)}
        onOpenFamiliasModal={() => setIsFamiliasModalOpen(true)}
        onOpenDrawer={() => setMobileDrawerOpen(true)}
        canCreate={Boolean(currentUser?.puede_crear)}
        canComputos={Boolean(currentUser?.puede_computos)}
        reqCount={reqItems.length}
      />

      {/* Notificaciones Toast */}
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />

      {/* Modal para asignar o limpiar foto y dibujo técnico */}
      <ImageModal
        isOpen={Boolean(editingImageItem)}
        item={editingImageItem}
        initialUrl={
          editingImageItem
            ? editingImageItem.imagen_url ||
              customImages[editingImageItem.title] ||
              ''
            : ''
        }
        initialDrawingUrl={
          editingImageItem ? editingImageItem.dibujo_tecnico_url || '' : ''
        }
        onClose={() => setEditingImageItem(null)}
        onSave={handleSaveCustomImage}
        onClear={handleClearCustomImage}
        onSaveDrawing={handleSaveDrawing}
        onClearDrawing={handleClearDrawing}
      />

      {/* Modal CRUD para Crear o Editar Material completo */}
      <MaterialModal
        isOpen={materialModalState.isOpen}
        mode={materialModalState.mode}
        item={materialModalState.item}
        familias={familias}
        onOpenFamiliasModal={() => setIsFamiliasModalOpen(true)}
        onClose={() =>
          setMaterialModalState({ isOpen: false, mode: 'create', item: null })
        }
        onSubmit={handleSaveMaterialModal}
      />

      {/* Modal CRUD de Familias de Materiales */}
      <FamiliasModal
        isOpen={isFamiliasModalOpen}
        onClose={() => setIsFamiliasModalOpen(false)}
        familias={familias}
        currentUser={currentUser}
        onFamiliasChanged={async (oldName, newName) => {
          await fetchFamilias();
          await fetchMateriales();
          if (oldName && newName && selectedCategory === oldName) {
            setSelectedCategory(newName);
          }
        }}
        onSelectFamiliaFilter={(famNombre) => {
          setSelectedCategory(famNombre);
          setCurrentPage(1);
          setActiveView('catalog');
        }}
        apiBaseUrl={API_BASE}
      />

      {/* Modal de Cómputos Métricos y Requisición de Materiales */}
      <RequisitionModal
        isOpen={isReqModalOpen}
        onClose={() => setIsReqModalOpen(false)}
        reqItems={reqItems}
        materialsImageMap={materialsImageMap}
        customImages={customImages}
        onUpdateItem={handleUpdateReqItem}
        onRemoveItem={handleRemoveReqItem}
        onClearAll={handleClearReq}
        onLoadRequisition={(items) => setReqItems(items)}
        apiBaseUrl={API_BASE}
      />

      {/* Modal de Ficha Técnica Detallada y Hoja de Datos PDF (Datasheet) */}
      <DatasheetModal
        isOpen={Boolean(datasheetItem)}
        item={datasheetItem}
        customImg={datasheetItem ? customImages[datasheetItem.title] : ''}
        currentUser={currentUser}
        onClose={() => setDatasheetItem(null)}
        onAddToReq={handleAddToReq}
        onEditMaterial={(item) =>
          setMaterialModalState({ isOpen: true, mode: 'edit', item })
        }
        onDatasheetUpdated={handleDatasheetUpdated}
        onDrawingUpdated={handleDrawingUpdated}
        apiBaseUrl={API_BASE}
      />

      {/* Modal de Gestión de Usuarios, Roles y Permisos (solo para ADMIN) */}
      <UsersModal
        isOpen={isUsersModalOpen}
        onClose={() => setIsUsersModalOpen(false)}
        currentUser={currentUser}
        onCurrentUserUpdated={(updatedUser) => {
          setCurrentUser(updatedUser);
          localStorage.setItem(AUTH_USER_KEY, JSON.stringify(updatedUser));
        }}
        apiBaseUrl={API_BASE}
      />

      {/* Modal de Herramientas Avanzadas: Carga Masiva + Auditoría */}
      <AdminToolsModal
        isOpen={adminToolsState.isOpen}
        initialTab={adminToolsState.tab}
        currentUser={currentUser}
        onClose={() => setAdminToolsState((prev) => ({ ...prev, isOpen: false }))}
        onBulkCompleted={(data) => {
          fetchMateriales();
          addToast(
            `${data.updatedCount} ${data.tipo === 'dibujo' ? 'planos' : 'fotos'} vinculados correctamente`,
            'success',
            'Carga masiva completada'
          );
        }}
      />
    </div>
  );
}
