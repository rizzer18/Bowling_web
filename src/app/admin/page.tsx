"use client";
import { useCallback, useEffect, useMemo, useState, FormEvent } from "react";
import axios from "axios";
import "./admin.css";

interface AdminReservation {
  id: string;
  date: string;
  tema: string;
  lanes?: number;
  slots: string[];
  time?: string;
  fullname?: string;
  telefon?: string;
  email?: string;
  osob?: number;
  note?: string;
  source?: "web" | "admin";
  createdAt: string;
}

interface SlotCheckItem {
  start: string;
  end: string;
  label: string;
  status: "available" | "occupied" | "closed" | "past";
  capacity?: number;
  bookedCount?: number;
  remaining?: number;
}

const ALL_SLOTS = [
  "15:00",
  "16:00",
  "17:00",
  "18:00",
  "19:00",
  "20:00",
  "21:00",
  "22:00",
];

const TEMA_OPTIONS = [
  { value: "Rezervace bowling", label: "Боулінг (1 доріжка)" },
  { value: "Rezervace bowling:2", label: "Боулінг (обидві доріжки — 2/2)" },
  { value: "Rezervace stolu", label: "Стіл / Подія" },
  { value: "Rezervace ping-pong", label: "Настільний теніс (1 з 2 столів)" },
  { value: "all", label: "Весь клуб (закрити все)" },
];

function getTemaLabel(tema: string, lanes?: number): string {
  if (tema === "Rezervace bowling") {
    return lanes && lanes >= 2 ? "Боулінг (2 доріжки)" : "Боулінг (1 доріжка)";
  }
  const found = TEMA_OPTIONS.find((t) => t.value === tema);
  return found ? found.label : tema;
}

function formatDateDisplay(iso: string): string {
  const parts = iso.split("-");
  if (parts.length !== 3) return iso;
  return `${parts[2]}.${parts[1]}.${parts[0]}`;
}

function formatSlotsText(slots: string[]): string {
  if (!slots.length) return "";
  const sorted = [...slots].sort();
  const hours = sorted.map((s) => parseInt(s.split(":")[0], 10));
  const ranges: string[] = [];
  let start = hours[0];
  let prev = hours[0];

  for (let i = 1; i < hours.length; i++) {
    if (hours[i] === prev + 1) {
      prev = hours[i];
    } else {
      ranges.push(
        `${String(start).padStart(2, "0")}:00 – ${String(prev + 1).padStart(2, "0")}:00`
      );
      start = hours[i];
      prev = hours[i];
    }
  }
  ranges.push(
    `${String(start).padStart(2, "0")}:00 – ${String(prev + 1).padStart(2, "0")}:00`
  );
  const count = sorted.length;
  const unit = count === 1 ? "1 hodina" : count <= 4 ? `${count} hodiny` : `${count} hodin`;
  return `${ranges.join(", ")} (${unit})`;
}

function getLocalTodayIso(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export default function AdminPage() {
  const [checkingAuth, setCheckingAuth] = useState<boolean>(true);
  const [authenticated, setAuthenticated] = useState<boolean>(false);

  // Login state
  const [password, setPassword] = useState<string>("");
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [authError, setAuthError] = useState<string>("");
  const [authLoading, setAuthLoading] = useState<boolean>(false);

  // Dashboard state
  const [reservations, setReservations] = useState<AdminReservation[]>([]);
  const [todayIso, setTodayIso] = useState<string>(getLocalTodayIso());
  const [loadingList, setLoadingList] = useState<boolean>(false);
  const [filterTab, setFilterTab] = useState<"upcoming" | "today" | "past" | "all">("upcoming");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // Create form state
  const [showCreate, setShowCreate] = useState<boolean>(false);
  const [createDate, setCreateDate] = useState<string>(getLocalTodayIso());
  const [createTema, setCreateTema] = useState<string>("Rezervace bowling");
  const [createSlots, setCreateSlots] = useState<string[]>([]);
  const [createFullname, setCreateFullname] = useState<string>("");
  const [createTelefon, setCreateTelefon] = useState<string>("+420 ");
  const [createEmail, setCreateEmail] = useState<string>("");
  const [createOsob, setCreateOsob] = useState<number>(4);
  const [createNote, setCreateNote] = useState<string>("");
  const [createError, setCreateError] = useState<string>("");
  const [creating, setCreating] = useState<boolean>(false);
  const [dateSlotsStatus, setDateSlotsStatus] = useState<SlotCheckItem[]>([]);

  const fetchReservations = useCallback(async () => {
    setLoadingList(true);
    try {
      const res = await axios.get("/api/send", { params: { admin: "1" } });
      setReservations(res.data.reservations || []);
      if (res.data.todayIso) {
        setTodayIso(res.data.todayIso);
      }
    } catch (err) {
      if (axios.isAxiosError(err) && err.response?.status === 401) {
        setAuthenticated(false);
      }
    } finally {
      setLoadingList(false);
    }
  }, []);

  useEffect(() => {
    async function checkSession() {
      try {
        const res = await axios.get("/api/admin/auth");
        if (res.data.authenticated) {
          setAuthenticated(true);
          await fetchReservations();
        }
      } catch {
        setAuthenticated(false);
      } finally {
        setCheckingAuth(false);
      }
    }
    checkSession();
  }, [fetchReservations]);

  // Fetch slot statuses for the create form date & tema
  useEffect(() => {
    if (!authenticated || !showCreate || !createDate) return;
    let active = true;
    const actualTema = createTema.startsWith("Rezervace bowling")
      ? "Rezervace bowling"
      : createTema;
    async function loadDaySlots() {
      try {
        const res = await axios.get("/api/send", {
          params: { date: createDate, tema: actualTema },
        });
        if (!active) return;
        setDateSlotsStatus(res.data.slots || []);
      } catch {
        if (!active) return;
        setDateSlotsStatus([]);
      }
    }
    loadDaySlots();
    return () => {
      active = false;
    };
  }, [authenticated, showCreate, createDate, createTema, reservations]);

  async function handleLogin(e: FormEvent) {
    e.preventDefault();
    setAuthError("");
    setAuthLoading(true);
    try {
      const res = await axios.post("/api/admin/auth", { password });
      if (res.data.authenticated) {
        setPassword("");
        setAuthenticated(true);
        await fetchReservations();
      }
    } catch (err) {
      if (axios.isAxiosError(err) && err.response?.status === 401) {
        setAuthError("Невірний пароль доступу.");
      } else {
        setAuthError("Помилка під час входу. Спробуйте ще раз.");
      }
    } finally {
      setAuthLoading(false);
    }
  }

  async function handleLogout() {
    await axios.delete("/api/admin/auth");
    setAuthenticated(false);
    setReservations([]);
  }

  async function handleDelete(id: string) {
    setDeletingId(id);
    try {
      await axios.delete("/api/send", { params: { id } });
      setReservations((prev) => prev.filter((r) => r.id !== id));
      setConfirmDeleteId(null);
    } catch {
      // Refresh list on error
      await fetchReservations();
    } finally {
      setDeletingId(null);
    }
  }

  function toggleCreateSlot(slotStart: string) {
    setCreateSlots((prev) =>
      prev.includes(slotStart)
        ? prev.filter((s) => s !== slotStart)
        : [...prev, slotStart].sort()
    );
  }

  async function handleCreateSubmit(e: FormEvent) {
    e.preventDefault();
    setCreateError("");

    if (!createFullname.trim()) {
      setCreateError("Вкажіть ім'я клієнта або назву резервації.");
      return;
    }
    if (!createDate) {
      setCreateError("Оберіть дату резервації.");
      return;
    }
    if (createSlots.length === 0) {
      setCreateError("Оберіть хоча б одну годину.");
      return;
    }

    setCreating(true);
    try {
      const formattedTime = formatSlotsText(createSlots);
      const isBothLanes = createTema === "Rezervace bowling:2";
      const actualTema = isBothLanes ? "Rezervace bowling" : createTema;

      await axios.post("/api/send", {
        adminCreate: true,
        date: createDate,
        tema: actualTema,
        lanes: isBothLanes ? 2 : 1,
        slots: createSlots,
        time: formattedTime,
        fullname: createFullname.trim(),
        telefon: createTelefon.trim() === "+420" ? "" : createTelefon.trim(),
        email: createEmail.trim(),
        osob: createOsob,
        note: createNote.trim(),
      });

      setCreateSlots([]);
      setCreateFullname("");
      setCreateTelefon("+420 ");
      setCreateEmail("");
      setCreateOsob(4);
      setCreateNote("");
      setShowCreate(false);
      await fetchReservations();
    } catch (err) {
      if (axios.isAxiosError(err) && err.response?.data?.message) {
        setCreateError(err.response.data.message);
      } else {
        setCreateError("Не вдалося створити резервацію.");
      }
    } finally {
      setCreating(false);
    }
  }

  function prefillFromUnscheduled(item: AdminReservation) {
    setCreateDate(item.date);
    setCreateTema(item.tema || "Rezervace bowling");
    setCreateFullname(item.fullname || "");
    setCreateTelefon(item.telefon || "+420 ");
    setCreateEmail(item.email || "");
    setCreateOsob(item.osob || 4);
    setCreateNote(item.note || "");
    setCreateSlots([]);
    setShowCreate(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  const stats = useMemo(() => {
    const total = reservations.length;
    const todayCount = reservations.filter((r) => r.date === todayIso).length;
    const upcomingCount = reservations.filter((r) => r.date >= todayIso).length;
    return { total, todayCount, upcomingCount };
  }, [reservations, todayIso]);

  const filteredReservations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const byTab = reservations.filter((r) => {
      if (filterTab === "today") return r.date === todayIso;
      if (filterTab === "upcoming") return r.date >= todayIso;
      if (filterTab === "past") return r.date < todayIso;
      return true;
    });

    const searched = q
      ? byTab.filter((r) => {
          const hay = [
            r.fullname,
            r.telefon,
            r.email,
            r.date,
            formatDateDisplay(r.date),
            r.note,
            r.time,
          ]
            .filter(Boolean)
            .join(" ")
            .toLowerCase();
          return hay.includes(q);
        })
      : byTab;

    return [...searched].sort((a, b) => {
      if (filterTab === "past") {
        return b.date.localeCompare(a.date);
      }
      if (a.date !== b.date) {
        return a.date.localeCompare(b.date);
      }
      const slotA = a.slots[0] || "99:99";
      const slotB = b.slots[0] || "99:99";
      return slotA.localeCompare(slotB);
    });
  }, [reservations, filterTab, searchQuery, todayIso]);

  if (checkingAuth) {
    return (
      <main className="admin-shell admin-centered">
        <div className="admin-loader">Перевірка доступу…</div>
      </main>
    );
  }

  if (!authenticated) {
    return (
      <main className="admin-shell admin-centered">
        <div className="admin-login-card">
          <div className="admin-lock-icon" aria-hidden="true">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7">
              <rect x="4" y="11" width="16" height="10" rx="2.5" />
              <path d="M8 11V7a4 4 0 0 1 8 0v4" strokeLinecap="round" />
            </svg>
          </div>

          <span className="admin-eyebrow">ЗАКРИТИЙ ДОСТУП · BOWLINGOVÝ CLUB SV</span>
          <h1 className="admin-login-title">Адмін-панель резервацій</h1>
          <p className="admin-login-sub">
            Введіть пароль адміністратора для перегляду та керування бронюваннями.
          </p>

          <form onSubmit={handleLogin} className="admin-login-form">
            <div className="admin-pass-wrap">
              <input
                type={showPassword ? "text" : "password"}
                className="admin-input"
                placeholder="Пароль адміністратора"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoFocus
                required
              />
              <button
                type="button"
                className="admin-pass-toggle"
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? "Сховати" : "Показати"}
              </button>
            </div>

            {authError && <div className="admin-error-box">{authError}</div>}

            <button
              type="submit"
              className="admin-primary-btn full-width-btn"
              disabled={authLoading}
            >
              {authLoading ? "Перевірка…" : "Увійти в панель →"}
            </button>
          </form>
        </div>
      </main>
    );
  }

  return (
    <main className="admin-shell">
      <div className="admin-container">
        {/* Top Bar */}
        <header className="admin-topbar">
          <div>
            <span className="admin-eyebrow">BOWLINGOVÝ CLUB SV · INTERNAL</span>
            <h1 className="admin-page-title">Керування резерваціями</h1>
          </div>

          <div className="admin-topbar-actions">
            <button
              type="button"
              className="admin-primary-btn"
              onClick={() => setShowCreate(!showCreate)}
            >
              {showCreate ? "✕ Закрити форму" : "+ Нова резервація"}
            </button>
            <button
              type="button"
              className="admin-ghost-btn"
              onClick={fetchReservations}
              disabled={loadingList}
            >
              {loadingList ? "Оновлення…" : "Оновити"}
            </button>
            <button
              type="button"
              className="admin-ghost-btn"
              onClick={handleLogout}
            >
              Вийти
            </button>
          </div>
        </header>

        {/* Metrics Strip */}
        <section className="admin-stats-grid">
          <div className="admin-stat-card">
            <span className="stat-label">Майбутні та сьогодні</span>
            <strong className="stat-value">{stats.upcomingCount}</strong>
          </div>
          <div className="admin-stat-card">
            <span className="stat-label">На сьогодні ({formatDateDisplay(todayIso)})</span>
            <strong className="stat-value">{stats.todayCount}</strong>
          </div>
          <div className="admin-stat-card">
            <span className="stat-label">Усього в базі</span>
            <strong className="stat-value">{stats.total}</strong>
          </div>
        </section>

        {/* Create Reservation Drawer */}
        {showCreate && (
          <section className="admin-create-panel">
            <div className="create-panel-header">
              <h2>Створити резервацію вручну</h2>
              <p>Обрані години одразу стануть недоступними (`OBSAZENO`) на сайті.</p>
            </div>

            <form onSubmit={handleCreateSubmit} className="admin-create-form">
              <div className="admin-form-grid">
                <div className="admin-field">
                  <label>Категорія</label>
                  <select
                    className="admin-input"
                    value={createTema}
                    onChange={(e) => setCreateTema(e.target.value)}
                  >
                    {TEMA_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="admin-field">
                  <label>Дата резервації</label>
                  <input
                    type="date"
                    className="admin-input tabular"
                    value={createDate}
                    onChange={(e) => {
                      setCreateDate(e.target.value);
                      setCreateSlots([]);
                    }}
                    required
                  />
                </div>
              </div>

              <div className="admin-field">
                <label>Оберіть години (натисніть одну або кілька)</label>
                <div className="admin-slots-picker">
                  {ALL_SLOTS.map((slotStart) => {
                    const h = parseInt(slotStart.split(":")[0], 10);
                    const label = `${slotStart} – ${String(h + 1).padStart(2, "0")}:00`;
                    const serverSlot = dateSlotsStatus.find((s) => s.start === slotStart);
                    const isOccupied = serverSlot?.status === "occupied";
                    const isClosed = serverSlot?.status === "closed";
                    const isSelected = createSlots.includes(slotStart);
                    const cap = serverSlot?.capacity ?? 1;
                    const rem = serverSlot?.remaining ?? cap;

                    let freeMeta = "Вільно";
                    if (cap === 2) {
                      freeMeta = `Вільно (${rem}/2)`;
                    }

                    return (
                      <button
                        key={slotStart}
                        type="button"
                        onClick={() => toggleCreateSlot(slotStart)}
                        className={`admin-slot-btn ${isSelected ? "selected" : ""} ${
                          isOccupied ? "occupied" : ""
                        } ${isClosed ? "closed" : ""}`}
                      >
                        <span className="admin-slot-time">{label}</span>
                        <span className="admin-slot-meta">
                          {isSelected
                            ? "Обрано"
                            : isOccupied
                            ? cap === 2
                              ? "Зайнято (0/2)"
                              : "Вже зайнято"
                            : isClosed
                            ? "Поза графіком"
                            : freeMeta}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="admin-form-grid">
                <div className="admin-field">
                  <label>Повне ім&apos;я / Назва</label>
                  <input
                    type="text"
                    className="admin-input"
                    placeholder="Jan Novák (тел. бронювання)"
                    value={createFullname}
                    onChange={(e) => setCreateFullname(e.target.value)}
                    required
                  />
                </div>

                <div className="admin-field">
                  <label>Телефон (необов&apos;язково)</label>
                  <input
                    type="text"
                    className="admin-input tabular"
                    placeholder="+420 123 456 789"
                    value={createTelefon}
                    onChange={(e) => setCreateTelefon(e.target.value)}
                  />
                </div>

                <div className="admin-field">
                  <label>Email (необов&apos;язково)</label>
                  <input
                    type="email"
                    className="admin-input"
                    placeholder="client@example.cz"
                    value={createEmail}
                    onChange={(e) => setCreateEmail(e.target.value)}
                  />
                </div>

                <div className="admin-field">
                  <label>Кількість осіб</label>
                  <input
                    type="number"
                    min={1}
                    max={60}
                    className="admin-input tabular"
                    value={createOsob}
                    onChange={(e) => setCreateOsob(Number(e.target.value) || 1)}
                  />
                </div>

                <div className="admin-field full-span">
                  <label>Примітка</label>
                  <textarea
                    className="admin-textarea"
                    placeholder="Додаткові деталі..."
                    value={createNote}
                    onChange={(e) => setCreateNote(e.target.value)}
                  />
                </div>
              </div>

              {createError && <div className="admin-error-box">{createError}</div>}

              <div className="create-actions-row">
                <button
                  type="button"
                  className="admin-ghost-btn"
                  onClick={() => setShowCreate(false)}
                >
                  Скасувати
                </button>
                <button
                  type="submit"
                  className="admin-primary-btn"
                  disabled={creating}
                >
                  {creating ? "Збереження…" : "Зберегти резервацію"}
                </button>
              </div>
            </form>
          </section>
        )}

        {/* Filter Tabs & Search */}
        <section className="admin-controls-bar">
          <div className="admin-tabs">
            <button
              type="button"
              className={`admin-tab ${filterTab === "upcoming" ? "active" : ""}`}
              onClick={() => setFilterTab("upcoming")}
            >
              Майбутні
            </button>
            <button
              type="button"
              className={`admin-tab ${filterTab === "today" ? "active" : ""}`}
              onClick={() => setFilterTab("today")}
            >
              Сьогодні
            </button>
            <button
              type="button"
              className={`admin-tab ${filterTab === "past" ? "active" : ""}`}
              onClick={() => setFilterTab("past")}
            >
              Минулі
            </button>
            <button
              type="button"
              className={`admin-tab ${filterTab === "all" ? "active" : ""}`}
              onClick={() => setFilterTab("all")}
            >
              Усі ({reservations.length})
            </button>
          </div>

          <input
            type="search"
            className="admin-search-input"
            placeholder="Пошук за ім'ям, телефоном, датою..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </section>

        {/* Reservations List */}
        <section className="admin-list">
          {filteredReservations.length === 0 ? (
            <div className="admin-empty-state">
              У цій категорії наразі немає резервацій.
            </div>
          ) : (
            filteredReservations.map((item) => {
              const isToday = item.date === todayIso;
              const isPast = item.date < todayIso;
              const hasSlots = item.slots && item.slots.length > 0;
              const displayTime =
                item.time ||
                (hasSlots ? formatSlotsText(item.slots) : "Час не вказано");

              return (
                <article
                  key={item.id}
                  className={`admin-res-card ${isPast ? "is-past" : ""}`}
                >
                  <div className="res-card-top">
                    <div className="res-date-cluster">
                      <span className="res-date-badge">
                        {formatDateDisplay(item.date)}
                      </span>
                      <span
                        className={`res-time-badge ${
                          !hasSlots ? "needs-time" : ""
                        }`}
                      >
                        {displayTime}
                      </span>
                      {isToday && <span className="res-tag today-tag">Сьогодні</span>}
                      <span className="res-tag">{getTemaLabel(item.tema, item.lanes)}</span>
                      <span className="res-source-tag">
                        {item.source === "admin" ? "Вручну" : "Через сайт"}
                      </span>
                    </div>

                    <div className="res-actions">
                      {!hasSlots && (
                        <button
                          type="button"
                          className="admin-ghost-btn small-btn"
                          onClick={() => prefillFromUnscheduled(item)}
                        >
                          + Призначити час
                        </button>
                      )}

                      {confirmDeleteId === item.id ? (
                        <div className="confirm-delete-group">
                          <button
                            type="button"
                            className="admin-danger-confirm-btn"
                            disabled={deletingId === item.id}
                            onClick={() => handleDelete(item.id)}
                          >
                            {deletingId === item.id ? "Видалення…" : "Підтвердити"}
                          </button>
                          <button
                            type="button"
                            className="admin-ghost-btn small-btn"
                            onClick={() => setConfirmDeleteId(null)}
                          >
                            Скасувати
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          className="admin-delete-btn"
                          onClick={() => setConfirmDeleteId(item.id)}
                        >
                          Видалити
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="res-details-row">
                    <div className="res-detail-item">
                      <span className="detail-label">Клієнт</span>
                      <strong className="detail-val">
                        {item.fullname || "Без імені"}
                      </strong>
                    </div>

                    {item.telefon && (
                      <div className="res-detail-item">
                        <span className="detail-label">Телефон</span>
                        <a href={`tel:${item.telefon}`} className="detail-link tabular">
                          {item.telefon}
                        </a>
                      </div>
                    )}

                    {item.email && (
                      <div className="res-detail-item">
                        <span className="detail-label">Email</span>
                        <a href={`mailto:${item.email}`} className="detail-link">
                          {item.email}
                        </a>
                      </div>
                    )}

                    {item.osob !== undefined && (
                      <div className="res-detail-item">
                        <span className="detail-label">Кількість осіб</span>
                        <strong className="detail-val tabular">{item.osob}</strong>
                      </div>
                    )}
                  </div>

                  {item.note && (
                    <div className="res-note-box">
                      <span className="detail-label">Примітка:</span> {item.note}
                    </div>
                  )}
                </article>
              );
            })
          )}
        </section>
      </div>
    </main>
  );
}
