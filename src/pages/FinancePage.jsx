
import { useCallback, useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import {
  ChevronDown,
  Menu,
  Plus,
  Search,
  Wallet,
  TrendingUp,
  TrendingDown,
  ShoppingBag,
  ArrowDownLeft,
  ArrowUpRight,
  Trash2,
  X,
  ChevronRight
} from "lucide-react";

import { useAuth } from "../context/AuthContext";
import { brandRepository } from "../repositories/brandRepository";
import { productRepository } from "../repositories/productRepository";
import { financeRepository } from "../repositories/financeRepository";
import BrandSidebar from "../components/layout/BrandSidebar";

// FORMATO DE DINERO
const money = v =>
  Number(v || 0).toLocaleString("es-AR", {
    style: "currency",
    currency: "ARS",
    maximumFractionDigits: 2
  });

// FORMATO DE FECHA
const getEntryDate = value => {
  if (value?.toDate) return value.toDate();
  if (value?.seconds) return new Date(value.seconds * 1000);
  if (value) return new Date(value);
  return null;
};

const dateLabel = value => {
  const d = getEntryDate(value);

  return d && !Number.isNaN(d.getTime())
    ? d.toLocaleDateString("es-AR", {
        day: "2-digit",
        month: "short",
        year: "numeric"
      })
    : "Fecha reciente";
};

// IDENTIFICAR MES DEL MOVIMIENTO
const getMonthKey = entry => {
  const date = getEntryDate(entry.createdAt);

  if (!date || Number.isNaN(date.getTime())) {
    return "sin-fecha";
  }

  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
};

// NOMBRE DEL MES
const getMonthLabel = key => {
  if (key === "sin-fecha") return "Sin fecha";

  const [year, month] = key.split("-");

  return new Date(Number(year), Number(month) - 1, 1)
    .toLocaleDateString("es-AR", {
      month: "long",
      year: "numeric"
    });
};

// MODAL DE MOVIMIENTOS
function MovementModal({ type, products, onClose, onSave, saving }) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [productId, setProductId] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");
  const [amountInput, setAmountInput] = useState("");

  const product = products.find(p => p.id === productId);

  const amount =
    type === "sale"
      ? Number(product?.salePrice || 0) * Number(quantity || 0)
      : 0;

  const filtered = products.filter(p =>
    p.name.toLowerCase().includes(search.toLowerCase())
  );

  const submit = async e => {
    e.preventDefault();
    setError("");

    if (type === "sale") {
      if (!product) {
        setError("Seleccioná un producto.");
        return;
      }

      if (
        Number(quantity) < 1 ||
        !Number.isInteger(Number(quantity))
      ) {
        setError("La cantidad debe ser un número entero mayor que cero.");
        return;
      }

      if (Number(quantity) > Number(product.stock || 0)) {
        setError(`Solo hay ${Number(product.stock || 0)} unidad(es) disponibles.`);
        return;
      }

      await onSave({
        type,
        name: `Venta · ${product.name}`,
        description: description.trim(),
        productId,
        productName: product.name,
        productImage: product.images?.[0]?.url || "",
        quantity: Number(quantity),
        unitPrice: Number(product.salePrice || 0),
        amount
      });
    } else {
      if (!name.trim()) {
        setError("Ingresá un nombre para el movimiento.");
        return;
      }

      await onSave({
        type,
        name: name.trim(),
        description: description.trim(),
        amount: Number(amountInput || 0)
      });
    }
  };

  return (
    <div
      className="modal-backdrop"
      onMouseDown={e =>
        e.target === e.currentTarget && onClose()
      }
    >
      <form
        className="modal-panel finance-modal"
        onSubmit={submit}
      >
        <div className="modal-heading">
          <div>
            <span className="eyebrow">
              FINANZAS / NUEVO MOVIMIENTO
            </span>

            <h2>
              {type === "sale"
                ? "Registrar venta"
                : type === "income"
                ? "Registrar ingreso"
                : "Registrar gasto"}
            </h2>

            <p>
              {type === "sale"
                ? "La venta descuenta unidades del stock automáticamente."
                : "Registrá el movimiento y agregá una descripción opcional."}
            </p>
          </div>

          <button
            type="button"
            className="icon-button"
            onClick={onClose}
          >
            <X size={19} />
          </button>
        </div>

        {type === "sale" ? (
          <>
            <label className="field">
              <span>Buscar producto *</span>

              <div className="finance-product-search">
                <Search size={16} />

                <input
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  placeholder="Escribí el nombre del producto..."
                />
              </div>
            </label>

            <div className="finance-product-results">
              {filtered.map(p => (
                <button
                  type="button"
                  key={p.id}
                  className={`finance-product-option ${
                    productId === p.id ? "selected" : ""
                  }`}
                  onClick={() => setProductId(p.id)}
                >
                  <span className="finance-product-thumb">
                    {p.images?.[0]?.url ? (
                      <img src={p.images[0].url} alt="" />
                    ) : (
                      <ShoppingBag size={19} />
                    )}
                  </span>

                  <span className="finance-product-info">
                    <strong>{p.name}</strong>
                    <small>
                      Stock: {Number(p.stock || 0)} · {money(p.salePrice)}
                    </small>
                  </span>

                  {productId === p.id && (
                    <span className="finance-selected-dot" />
                  )}
                </button>
              ))}

              {!filtered.length && (
                <p className="finance-no-products">
                  No se encontraron productos.
                </p>
              )}
            </div>

            <label className="field">
              <span>Cantidad *</span>

              <input
                type="number"
                min="1"
                step="1"
                max={product?.stock || undefined}
                value={quantity}
                onChange={e => setQuantity(e.target.value)}
              />
            </label>

            {product && (
              <div className="finance-sale-preview">
                <div>
                  <small>Precio por unidad</small>
                  <strong>{money(product.salePrice)}</strong>
                </div>

                <div>
                  <small>Stock después de vender</small>
                  <strong>
                    {Math.max(
                      0,
                      Number(product.stock || 0) -
                      Number(quantity || 0)
                    )}{" "}
                    unidades
                  </strong>
                </div>

                <div className="finance-preview-total">
                  <small>Ingreso de la venta</small>
                  <strong>{money(amount)}</strong>
                </div>
              </div>
            )}
          </>
        ) : (
          <>
            <label className="field">
              <span>Nombre *</span>

              <input
                required
                value={name}
                onChange={e => setName(e.target.value)}
                placeholder={
                  type === "income"
                    ? "Ej. Aporte de capital"
                    : "Ej. Compra de materiales"
                }
              />
            </label>

            <label className="field">
              <span>Importe *</span>

              <input
                required
                type="number"
                min="0.01"
                step="0.01"
                value={amountInput}
                onChange={e => setAmountInput(e.target.value)}
                placeholder="0,00"
              />
            </label>
          </>
        )}

        <label className="field">
          <span>Descripción (opcional)</span>

          <textarea
            rows="3"
            value={description}
            onChange={e => setDescription(e.target.value)}
            placeholder="Detalles del movimiento..."
          />
        </label>

        {error && (
          <div className="form-error">{error}</div>
        )}

        <div className="modal-actions">
          <button
            type="button"
            className="button button-ghost"
            onClick={onClose}
          >
            Cancelar
          </button>

          <button
            className="button button-primary"
            disabled={saving}
          >
            {saving ? "Guardando..." : "Guardar movimiento"}
          </button>
        </div>
      </form>
    </div>
  );
}

// PÁGINA DE FINANZAS
export default function FinancePage() {
  const { brandId } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [brand, setBrand] = useState(null);
  const [products, setProducts] = useState([]);
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [modal, setModal] = useState(null);
  const [search, setSearch] = useState("");
  const [expanded, setExpanded] = useState({});

  // ACTUALIZAR DATOS
  const refresh = useCallback(async () => {
    const [p, e] = await Promise.all([
      productRepository.getAll(brandId),
      financeRepository.getAll(brandId)
    ]);

    setProducts(p);
    setEntries(e);
  }, [brandId]);

  // ACCIONES DESDE URL
  useEffect(() => {
    const action = new URLSearchParams(location.search).get("new");

    if (action && !loading) {
      setModal(
        action === "income"
          ? "income"
          : action === "sale"
          ? "sale"
          : "expense"
      );

      navigate(`/brand/${brandId}/finance`, {
        replace: true
      });
    }
  }, [location.search, loading, brandId, navigate]);

  // CARGAR INFORMACIÓN
  useEffect(() => {
    let alive = true;

    Promise.all([
      brandRepository.getById(brandId, user.uid),
      productRepository.getAll(brandId),
      financeRepository.getAll(brandId)
    ])
      .then(([b, p, e]) => {
        if (!alive) return;

        if (!b) {
          navigate("/brands");
          return;
        }

        setBrand(b);
        setProducts(p);
        setEntries(e);
      })
      .catch(e => setError(e.message))
      .finally(() => alive && setLoading(false));

    return () => {
      alive = false;
    };
  }, [brandId, user.uid, navigate]);

  // TOTALES GENERALES
  const totals = useMemo(
    () =>
      entries.reduce(
        (a, e) => {
          if (e.type === "expense") {
            a.expenses += Number(e.amount || 0);
          } else {
            a.income += Number(e.amount || 0);
          }

          return a;
        },
        { income: 0, expenses: 0 }
      ),
    [entries]
  );

  // BUSCAR MOVIMIENTOS
  const filtered = useMemo(
    () =>
      entries.filter(e =>
        `${e.name || ""} ${e.description || ""} ${
          e.productName || ""
        }`
          .toLowerCase()
          .includes(search.toLowerCase())
      ),
    [entries, search]
  );

  // AGRUPAR MOVIMIENTOS POR MES
  const groupedEntries = useMemo(() => {
    const groups = {};

    filtered.forEach(entry => {
      const key = getMonthKey(entry);

      if (!groups[key]) {
        groups[key] = [];
      }

      groups[key].push(entry);
    });

    return Object.entries(groups).sort(([a], [b]) => {
      if (a === "sin-fecha") return 1;
      if (b === "sin-fecha") return -1;

      return b.localeCompare(a);
    });
  }, [filtered]);

  // GUARDAR MOVIMIENTO
  const save = async data => {
    setSaving(true);
    setError("");

    try {
      await financeRepository.createMovement(brandId, data);
      setModal(null);
      await refresh();
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  };

  // ELIMINAR MOVIMIENTO
  const remove = async entry => {
    if (
      !window.confirm(
        entry.type === "sale"
          ? "¿Eliminar esta venta? Se devolverán las unidades al stock."
          : "¿Eliminar este movimiento?"
      )
    ) {
      return;
    }

    try {
      await financeRepository.remove(brandId, entry);
      await refresh();
    } catch (e) {
      setError(e.message);
    }
  };

  if (loading || !brand) {
    return (
      <div className="app-loader">
        <span className="loader" /> Cargando finanzas...
      </div>
    );
  }

  return (
    <div className="dashboard-shell">
      <BrandSidebar brand={brand} active="Finanzas" />

      <main className="dashboard-main">
        <header className="dashboard-topbar">
          <button
            className="mobile-menu"
            aria-label="Abrir menú"
            onClick={() =>
              window.dispatchEvent(
                new Event("toggle-mobile-sidebar")
              )
            }
          >
            <Menu size={20} />
          </button>

          <div className="top-search">
            <span>⌕</span>
            <input placeholder={`Buscar en ${brand.name}...`} />
          </div>

          <div className="top-user">
            <div className="avatar">
              {(user.displayName || user.email || "A")
                .slice(0, 1)
                .toUpperCase()}
            </div>

            <div>
              <strong>
                {user.displayName || user.email?.split("@")[0]}
              </strong>
              <small>Administrador</small>
            </div>

            <ChevronDown size={15} />
          </div>
        </header>

        <div className="finance-page">
          {/* ENCABEZADO */}
          <div className="finance-heading">
            <div>
              <span className="eyebrow">
                GESTIÓN DE MARCA / ADMINISTRACIÓN
              </span>

              <h1>Finanzas</h1>

              <p>
                Controlá ventas, ingresos y gastos de {brand.name}.
              </p>
            </div>

            <div className="finance-actions">
              <button
                className="button button-secondary"
                onClick={() => setModal("expense")}
              >
                <TrendingDown size={15} /> Nuevo gasto
              </button>

              <button
                className="button button-secondary"
                onClick={() => setModal("income")}
              >
                <TrendingUp size={15} /> Nuevo ingreso
              </button>

              <button
                className="button button-primary"
                onClick={() => setModal("sale")}
              >
                <Plus size={16} /> Registrar venta
              </button>
            </div>
          </div>

          {/* ESTADÍSTICAS GENERALES */}
          <div className="finance-stats">
            <article>
              <span className="finance-stat-icon green">
                <ArrowDownLeft />
              </span>
              <small>Ingresos totales</small>
              <strong>{money(totals.income)}</strong>
              <em>Incluye ventas e ingresos manuales</em>
            </article>

            <article>
              <span className="finance-stat-icon red">
                <ArrowUpRight />
              </span>
              <small>Gastos totales</small>
              <strong>{money(totals.expenses)}</strong>
              <em>Todos los egresos registrados</em>
            </article>

            <article>
              <span className="finance-stat-icon purple">
                <Wallet />
              </span>
              <small>Balance</small>
              <strong
                className={
                  totals.income - totals.expenses >= 0
                    ? "positive"
                    : "negative"
                }
              >
                {money(totals.income - totals.expenses)}
              </strong>
              <em>Ingresos menos gastos</em>
            </article>

            <article>
              <span className="finance-stat-icon blue">
                <ShoppingBag />
              </span>
              <small>Ventas registradas</small>
              <strong>
                {entries.filter(e => e.type === "sale").length}
              </strong>
              <em>Stock descontado automáticamente</em>
            </article>
          </div>

          {/* MOVIMIENTOS */}
          <div className="finance-list-heading">
            <div>
              <h2>Movimientos</h2>
              <p>
                Seleccioná un movimiento para ver su descripción.
              </p>
            </div>

            <div className="search-box">
              <Search size={15} />

              <input
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Buscar movimiento..."
              />
            </div>
          </div>

          {error && (
            <div className="form-error global-error">
              {error}
            </div>
          )}

          {/* SEPARACIÓN MENSUAL */}
          {groupedEntries.length ? (
            <div className="finance-months">
              {groupedEntries.map(([month, monthEntries]) => {
                const monthIncome = monthEntries
                  .filter(e => e.type !== "expense")
                  .reduce(
                    (sum, e) => sum + Number(e.amount || 0),
                    0
                  );

                const monthExpenses = monthEntries
                  .filter(e => e.type === "expense")
                  .reduce(
                    (sum, e) => sum + Number(e.amount || 0),
                    0
                  );

                return (
                  <section
                    className="finance-month"
                    key={month}
                  >
                    <div className="finance-month-header">
                      <div>
                        <h3>{getMonthLabel(month)}</h3>

                        <span>
                          {monthEntries.length} movimientos
                        </span>
                      </div>

                      <div className="finance-month-totals">
                        <span className="positive">
                          +{money(monthIncome)}
                        </span>

                        <span className="negative">
                          −{money(monthExpenses)}
                        </span>
                      </div>
                    </div>

                    <div className="finance-movements">
                      {monthEntries.map(entry => {
                        const sale = entry.type === "sale";
                        const income =
                          entry.type === "income" || sale;

                        const open = !!expanded[entry.id];

                        return (
                          <article
                            className={`finance-entry ${
                              income ? "income" : "expense"
                            }`}
                            key={entry.id}
                          >
                            <button
                              className="finance-entry-main"
                              onClick={() =>
                                setExpanded(v => ({
                                  ...v,
                                  [entry.id]: !v[entry.id]
                                }))
                              }
                            >
                              <span
                                className={`finance-entry-icon ${
                                  income ? "green" : "red"
                                }`}
                              >
                                {sale ? (
                                  <ShoppingBag size={18} />
                                ) : income ? (
                                  <ArrowDownLeft size={18} />
                                ) : (
                                  <ArrowUpRight size={18} />
                                )}
                              </span>

                              <span className="finance-entry-copy">
                                <strong>
                                  {entry.name ||
                                    entry.productName ||
                                    "Movimiento"}
                                </strong>

                                <small>
                                  {sale
                                    ? "Venta"
                                    : income
                                    ? "Ingreso"
                                    : "Gasto"}
                                  {" · "}
                                  {dateLabel(entry.createdAt)}
                                </small>
                              </span>

                              <strong
                                className={`finance-entry-amount ${
                                  income ? "positive" : "negative"
                                }`}
                              >
                                {income ? "+" : "−"}
                                {money(entry.amount)}
                              </strong>

                              <ChevronRight
                                className={open ? "rotated" : ""}
                                size={17}
                              />
                            </button>

                            {open && (
                              <div className="finance-entry-detail">
                                {sale && (
                                  <div className="finance-entry-product">
                                    {entry.productImage && (
                                      <img
                                        src={entry.productImage}
                                        alt=""
                                      />
                                    )}

                                    <span>
                                      <strong>
                                        {entry.productName}
                                      </strong>

                                      <small>
                                        {entry.quantity} unidad(es) ×{" "}
                                        {money(entry.unitPrice)}
                                      </small>
                                    </span>
                                  </div>
                                )}

                                <p>
                                  {entry.description ||
                                    "Sin descripción adicional."}
                                </p>

                                <div className="finance-entry-detail-foot">
                                  <span>
                                    Importe:{" "}
                                    <strong>
                                      {money(entry.amount)}
                                    </strong>
                                  </span>

                                  <button
                                    onClick={() => remove(entry)}
                                  >
                                    <Trash2 size={14} />
                                    Eliminar movimiento
                                  </button>
                                </div>
                              </div>
                            )}
                          </article>
                        );
                      })}
                    </div>
                  </section>
                );
              })}
            </div>
          ) : (
            <div className="finance-empty">
              <Wallet size={35} />

              <strong>
                {search
                  ? "No encontramos movimientos"
                  : "Todavía no hay movimientos"}
              </strong>

              <p>
                Registrá una venta, un ingreso o un gasto para
                comenzar a llevar las cuentas.
              </p>

              <button
                className="button button-primary"
                onClick={() => setModal("sale")}
              >
                <Plus size={15} /> Registrar primera venta
              </button>
            </div>
          )}
        </div>

        <footer className="dashboard-footer">
          MULTI-STORE <span>·</span> FINANZAS <span>·</span>{" "}
          {brand.name.toUpperCase()}
        </footer>
      </main>

      {modal && (
        <MovementModal
          type={modal}
          products={products}
          onClose={() => setModal(null)}
          onSave={save}
          saving={saving}
        />
      )}
    </div>
  );
}
