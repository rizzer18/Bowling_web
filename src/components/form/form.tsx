"use client";
import { useEffect, useMemo, useState } from "react";
import { Formik, Form, Field, ErrorMessage } from "formik";
import { object, string, boolean, number, array } from "yup";
import "./form.css";
import axios from "axios";
import { MailSend } from "@/interfaces/mailSend";
import Link from "next/link";

interface SlotItem {
  start: string;
  end: string;
  label: string;
  status: "available" | "occupied" | "closed" | "past";
  capacity?: number;
  bookedCount?: number;
  remaining?: number;
  bookedIds?: string[];
}

interface DayQuickOption {
  iso: string;
  weekdayShort: string;
  dayMonth: string;
  isToday: boolean;
}

const CZECH_DAYS_SHORT = ["Ne", "Po", "Út", "St", "Čt", "Pá", "So"];
const CZECH_DAYS_FULL = [
  "Neděle",
  "Pondělí",
  "Úterý",
  "Středa",
  "Čtvrtek",
  "Pátek",
  "Sobota",
];

const DEFAULT_SLOT_STARTS = [
  "15:00",
  "16:00",
  "17:00",
  "18:00",
  "19:00",
  "20:00",
  "21:00",
  "22:00",
];

function toLocalIsoDate(d: Date): string {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function getSavedValue(key: string, fallback: string): string {
  if (typeof window === "undefined") return fallback;
  return localStorage.getItem(key) || fallback;
}

function formatSlotsRange(slots: string[]): string {
  if (!slots.length) return "";
  const sorted = [...slots].sort();
  const hours = sorted.map((s) => parseInt(s.split(":")[0], 10));

  const ranges: string[] = [];
  let rangeStart = hours[0];
  let prev = hours[0];

  for (let i = 1; i < hours.length; i++) {
    if (hours[i] === prev + 1) {
      prev = hours[i];
    } else {
      ranges.push(
        `${String(rangeStart).padStart(2, "0")}:00 – ${String(prev + 1).padStart(2, "0")}:00`
      );
      rangeStart = hours[i];
      prev = hours[i];
    }
  }
  ranges.push(
    `${String(rangeStart).padStart(2, "0")}:00 – ${String(prev + 1).padStart(2, "0")}:00`
  );

  const count = sorted.length;
  const unit = count === 1 ? "1 hodina" : count >= 2 && count <= 4 ? `${count} hodiny` : `${count} hodin`;
  return `${ranges.join(", ")} (${unit})`;
}

const RESERVATION_TYPES = [
  {
    value: "Rezervace bowling",
    title: "Bowlingová dráha",
    meta: "300 Kč / hod · až 8 osob",
  },
  {
    value: "Rezervace stolu",
    title: "Stůl & Prostory",
    meta: "Oslavy, akce · až 50 osob",
  },
  {
    value: "Rezervace ping-pong",
    title: "Stolní tenis",
    meta: "2 stoly k dispozici",
  },
];

export function Forma(props: {
  width?: number;
  initialTema?: string;
  onClose?: () => void;
}) {
  const todayIso = useMemo(() => toLocalIsoDate(new Date()), []);

  const quickDays = useMemo<DayQuickOption[]>(() => {
    const list: DayQuickOption[] = [];
    const base = new Date();
    for (let i = 0; i < 7; i++) {
      const d = new Date(base.getFullYear(), base.getMonth(), base.getDate() + i);
      list.push({
        iso: toLocalIsoDate(d),
        weekdayShort: i === 0 ? "Dnes" : i === 1 ? "Zítra" : CZECH_DAYS_SHORT[d.getDay()],
        dayMonth: `${d.getDate()}.${d.getMonth() + 1}.`,
        isToday: i === 0,
      });
    }
    return list;
  }, []);

  const [slotsData, setSlotsData] = useState<SlotItem[]>([]);
  const [openingHoursLabel, setOpeningHoursLabel] = useState<string>("15:00 – 21:00");
  const [loadingSlots, setLoadingSlots] = useState<boolean>(false);
  const [submitStatus, setSubmitStatus] = useState<{
    type: "idle" | "success" | "error";
    message?: string;
    summary?: { tema: string; date: string; time: string };
  }>({ type: "idle" });

  const validation = object().shape({
    fullname: string().trim().required("Zadejte jméno a příjmení"),
    email: string()
      .trim()
      .required("Zadejte e-mail")
      .email("Neplatná e-mailová adresa"),
    telefon: string()
      .required("Zadejte telefonní číslo")
      .matches(/^\+420\s?\d{3}\s?\d{3}\s?\d{3}$/, "Formát: +420 123 456 789"),
    date: string()
      .required("Vyberte datum")
      .test("not-past", "Datum nesmí být v minulosti", (val) => {
        if (!val) return false;
        return val >= todayIso;
      }),
    slots: array()
      .of(string().required())
      .min(1, "Vyberte alespoň jeden volný časový blok"),
    souhlas: boolean().oneOf([true], "Potvrďte souhlas se zpracováním údajů"),
    osob: number()
      .typeError("Zadejte počet osob")
      .min(1, "Minimálně 1 osoba")
      .max(50, "Maximálně 50 osob"),
    Poznamka: string().max(1000),
  });

  function saveDraftToStorage(values: Record<string, unknown>) {
    if (typeof window === "undefined") return;
    Object.entries(values).forEach(([k, v]) => {
      if (Array.isArray(v)) {
        localStorage.setItem(k, JSON.stringify(v));
      } else {
        localStorage.setItem(k, String(v ?? ""));
      }
    });
  }

  const savedSlots = useMemo<string[]>(() => {
    if (typeof window === "undefined") return [];
    try {
      const raw = localStorage.getItem("slots");
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }, []);

  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape" && props.onClose) {
        props.onClose();
      }
    };
    window.addEventListener("keydown", handleEsc);
    return () => window.removeEventListener("keydown", handleEsc);
  }, [props]);

  return (
    <div
      className="form-modal-backdrop"
      onClick={() => props.onClose?.()}
      role="dialog"
      aria-modal="true"
      aria-labelledby="reservation-modal-title"
    >
      <div className="form-modal-card" onClick={(e) => e.stopPropagation()}>
        {props.onClose && (
          <button
            type="button"
            className="form-close-btn"
            onClick={props.onClose}
            aria-label="Zavřít okno rezervace"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
              <path d="M18 6L6 18M6 6l12 12" strokeLinecap="round" />
            </svg>
          </button>
        )}

        {submitStatus.type === "success" && submitStatus.summary ? (
          <div className="form-success-state">
            <div className="form-success-icon">
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                <path d="M20 6L9 17l-5-5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
            <span className="form-eyebrow">ŽÁDOST ODESLÁNA</span>
            <h2 className="form-modal-title">Rezervace byla přijata</h2>
            <p className="form-modal-subtitle">
              Brzy se vám ozveme telefonicky pro finální potvrzení vašeho termínu.
            </p>

            <div className="form-success-summary">
              <div className="summary-row">
                <span>Typ rezervace</span>
                <strong>{submitStatus.summary.tema}</strong>
              </div>
              <div className="summary-row">
                <span>Datum</span>
                <strong>{submitStatus.summary.date}</strong>
              </div>
              <div className="summary-row">
                <span>Rezervovaný čas</span>
                <strong>{submitStatus.summary.time}</strong>
              </div>
            </div>

            <button
              type="button"
              className="form-primary-btn full-btn"
              onClick={() => props.onClose?.()}
            >
              Hotovo
            </button>
          </div>
        ) : (
          <>
            <div className="form-modal-header">
              <span className="form-eyebrow">ONLINE REZERVACE</span>
              <h2 className="form-modal-title" id="reservation-modal-title">
                Vyberte termín a čas
              </h2>
              <p className="form-modal-subtitle">
                Rezervace je platná po našem telefonickém potvrzení
              </p>
            </div>

            <Formik
              initialValues={{
                fullname: getSavedValue("fullname", ""),
                email: getSavedValue("email", ""),
                telefon: getSavedValue("telefon", "+420 "),
                tema:
                  props.initialTema ||
                  getSavedValue("tema", "Rezervace bowling"),
                lanes:
                  parseInt(getSavedValue("lanes", "1"), 10) === 2 ? 2 : 1,
                date: getSavedValue("date", todayIso) >= todayIso
                  ? getSavedValue("date", todayIso)
                  : todayIso,
                slots: savedSlots,
                osob: parseInt(getSavedValue("osob", "2"), 10) || 2,
                Poznamka: getSavedValue("Poznamka", ""),
                souhlas: false,
              }}
              validationSchema={validation}
              onSubmit={async (values, { setSubmitting }) => {
                setSubmitStatus({ type: "idle" });
                const formattedTime = formatSlotsRange(values.slots);
                const activeLanes =
                  values.tema === "Rezervace bowling" ? values.lanes : 1;
                const payload: MailSend = {
                  fullname: values.fullname,
                  email: values.email,
                  telefon: values.telefon,
                  tema: values.tema,
                  lanes: activeLanes,
                  date: values.date,
                  time: formattedTime,
                  slots: [...values.slots].sort(),
                  osob: values.osob,
                  Poznamka: values.Poznamka,
                  souhlas: values.souhlas,
                };

                try {
                  const response = await axios.post("/api/send", payload, {
                    headers: { "Content-Type": "application/json" },
                  });

                  if (response.status === 200) {
                    if (typeof window !== "undefined") {
                      try {
                        const existingRaw =
                          localStorage.getItem("bowling_client_bookings_v2") || "[]";
                        const existing = JSON.parse(existingRaw);
                        const updatedBookings = [
                          ...(Array.isArray(existing) ? existing : []),
                          {
                            id: response.data?.reservationId || `local-${Date.now()}`,
                            date: values.date,
                            tema: values.tema,
                            lanes: activeLanes,
                            slots: payload.slots,
                          },
                        ];
                        [
                          "fullname",
                          "email",
                          "telefon",
                          "tema",
                          "lanes",
                          "date",
                          "slots",
                          "osob",
                          "Poznamka",
                          "souhlas",
                        ].forEach((key) => localStorage.removeItem(key));
                        localStorage.removeItem("bowling_client_bookings_v1");
                        localStorage.setItem(
                          "bowling_client_bookings_v2",
                          JSON.stringify(updatedBookings)
                        );
                      } catch {
                        // Ignore localStorage quota/parse issues
                      }
                    }
                    setSubmitStatus({
                      type: "success",
                      summary: {
                        tema:
                          values.tema === "Rezervace bowling"
                            ? `Bowling (${activeLanes === 2 ? "2 dráhy" : "1 dráha"})`
                            : RESERVATION_TYPES.find((t) => t.value === values.tema)
                                ?.title || values.tema,
                        date: values.date.split("-").reverse().join(". "),
                        time: formattedTime,
                      },
                    });
                  } else {
                    setSubmitStatus({
                      type: "error",
                      message: "Něco se nepodařilo, zkuste to prosím znovu.",
                    });
                  }
                } catch (err: unknown) {
                  let msg = "Chyba při odesílání rezervace. Zkuste to prosím znovu nebo zavolejte.";
                  if (axios.isAxiosError(err) && err.response?.data?.message) {
                    msg = err.response.data.message;
                  }
                  setSubmitStatus({ type: "error", message: msg });
                } finally {
                  setSubmitting(false);
                }
              }}
            >
              {({ isSubmitting, values, setFieldValue }) => (
                <ReservationFormFields
                  values={values}
                  isSubmitting={isSubmitting}
                  setFieldValue={setFieldValue}
                  todayIso={todayIso}
                  quickDays={quickDays}
                  slotsData={slotsData}
                  setSlotsData={setSlotsData}
                  openingHoursLabel={openingHoursLabel}
                  setOpeningHoursLabel={setOpeningHoursLabel}
                  loadingSlots={loadingSlots}
                  setLoadingSlots={setLoadingSlots}
                  submitError={submitStatus.type === "error" ? submitStatus.message : undefined}
                  onSaveDraft={() => saveDraftToStorage(values)}
                />
              )}
            </Formik>
          </>
        )}
      </div>
    </div>
  );
}

function ReservationFormFields(props: {
  values: {
    fullname: string;
    email: string;
    telefon: string;
    tema: string;
    lanes: number;
    date: string;
    slots: string[];
    osob: number;
    Poznamka: string;
    souhlas: boolean;
  };
  isSubmitting: boolean;
  setFieldValue: (field: string, value: unknown, shouldValidate?: boolean) => void;
  todayIso: string;
  quickDays: DayQuickOption[];
  slotsData: SlotItem[];
  setSlotsData: (items: SlotItem[]) => void;
  openingHoursLabel: string;
  setOpeningHoursLabel: (val: string) => void;
  loadingSlots: boolean;
  setLoadingSlots: (val: boolean) => void;
  submitError?: string;
  onSaveDraft: () => void;
}) {
  const {
    values,
    isSubmitting,
    setFieldValue,
    todayIso,
    quickDays,
    slotsData,
    setSlotsData,
    openingHoursLabel,
    setOpeningHoursLabel,
    loadingSlots,
    setLoadingSlots,
    submitError,
    onSaveDraft,
  } = props;

  useEffect(() => {
    let active = true;
    async function loadAvailability() {
      if (!values.date) return;
      setLoadingSlots(true);
      try {
        const res = await axios.get("/api/send", {
          params: { date: values.date, tema: values.tema },
        });
        if (!active) return;

        const now = new Date();
        const currentHour = now.getHours();
        const isSelectedToday = values.date === todayIso;

        let localBookings: {
          id?: string;
          date?: string;
          tema?: string;
          lanes?: number;
          slots?: string[];
        }[] = [];
        if (typeof window !== "undefined") {
          try {
            const localRaw =
              localStorage.getItem("bowling_client_bookings_v2") || "[]";
            const parsed = JSON.parse(localRaw);
            if (Array.isArray(parsed)) {
              localBookings = parsed;
            }
          } catch {
            // Ignore parse error
          }
        }

        const computedSlots: SlotItem[] = (res.data.slots || []).map(
          (item: SlotItem) => {
            const startHour = parseInt(item.start.split(":")[0], 10);
            const serverIds = new Set(item.bookedIds || []);
            const cap = item.capacity ?? (values.tema === "Rezervace bowling" ? 2 : 1);

            // Count only local bookings not yet present in server response (e.g. cold start fallback)
            let extraLocalUsed = 0;
            for (const b of localBookings) {
              if (
                b.date === values.date &&
                b.tema === values.tema &&
                Array.isArray(b.slots) &&
                b.slots.includes(item.start) &&
                (!b.id || !serverIds.has(b.id))
              ) {
                extraLocalUsed += Math.max(1, b.lanes || 1);
              }
            }

            const baseRemaining = item.remaining ?? (item.status === "available" ? cap : 0);
            const effectiveRemaining = Math.max(0, baseRemaining - extraLocalUsed);

            if (item.status === "available" && effectiveRemaining <= 0) {
              return { ...item, remaining: 0, status: "occupied" as const };
            }
            if (
              item.status === "available" &&
              isSelectedToday &&
              startHour <= currentHour
            ) {
              return { ...item, remaining: effectiveRemaining, status: "past" as const };
            }
            return { ...item, remaining: effectiveRemaining };
          }
        );

        setSlotsData(computedSlots);
        setOpeningHoursLabel(res.data.openingHours || "15:00 – 21:00");

        // Keep only selected slots that have enough remaining lanes/units
        const requiredUnits =
          values.tema === "Rezervace bowling" ? values.lanes : 1;
        const availableSet = new Set(
          computedSlots
            .filter(
              (s) =>
                s.status === "available" && (s.remaining ?? 2) >= requiredUnits
            )
            .map((s) => s.start)
        );
        const filteredSelected = values.slots.filter((s) => availableSet.has(s));
        if (filteredSelected.length !== values.slots.length) {
          setFieldValue("slots", filteredSelected, false);
        }
      } catch {
        if (!active) return;
        const fallback: SlotItem[] = DEFAULT_SLOT_STARTS.map((start) => {
          const h = parseInt(start.split(":")[0], 10);
          const end = `${String(h + 1).padStart(2, "0")}:00`;
          return {
            start,
            end,
            label: `${start} – ${end}`,
            status: "available",
          };
        });
        setSlotsData(fallback);
      } finally {
        if (active) setLoadingSlots(false);
      }
    }

    loadAvailability();
    return () => {
      active = false;
    };
  }, [values.date, values.tema]);

  const selectedDayDisplay = useMemo(() => {
    const [y, m, d] = values.date.split("-").map(Number);
    if (!y || !m || !d) return "";
    const dt = new Date(y, m - 1, d);
    return `${CZECH_DAYS_FULL[dt.getDay()]} ${d}. ${m}. ${y}`;
  }, [values.date]);

  const toggleSlot = (start: string) => {
    const exists = values.slots.includes(start);
    const next = exists
      ? values.slots.filter((s) => s !== start)
      : [...values.slots, start].sort();
    setFieldValue("slots", next, true);
  };

  // Re-validate selected slots if user switches from 1 lane to 2 lanes
  useEffect(() => {
    if (!slotsData.length || !values.slots.length) return;
    const requiredUnits =
      values.tema === "Rezervace bowling" ? values.lanes : 1;
    const validSet = new Set(
      slotsData
        .filter(
          (s) => s.status === "available" && (s.remaining ?? 2) >= requiredUnits
        )
        .map((s) => s.start)
    );
    const filtered = values.slots.filter((s) => validSet.has(s));
    if (filtered.length !== values.slots.length) {
      setFieldValue("slots", filtered, false);
    }
  }, [values.lanes, values.tema, slotsData]);

  const formattedSelection = formatSlotsRange(values.slots);
  const activeBowlingLanes =
    values.tema === "Rezervace bowling" ? values.lanes : 1;
  const estimatedPrice =
    values.tema === "Rezervace bowling"
      ? values.slots.length * 300 * activeBowlingLanes
      : null;

  return (
    <Form className="reservation-form">
      {/* 1. Reservation Type Selector */}
      <div className="form-section-block">
        <label className="form-section-label">1. Co si přejete rezervovat</label>
        <div className="tema-selector-grid">
          {RESERVATION_TYPES.map((item) => {
            const isActive = values.tema === item.value;
            return (
              <button
                key={item.value}
                type="button"
                className={`tema-option-card ${isActive ? "active" : ""}`}
                onClick={() => setFieldValue("tema", item.value)}
              >
                <span className="tema-option-title">{item.title}</span>
                <span className="tema-option-meta">{item.meta}</span>
              </button>
            );
          })}
        </div>

        {values.tema === "Rezervace bowling" && (
          <div className="lanes-selector-wrap">
            <span className="lanes-selector-label">Počet drah:</span>
            <div className="lanes-selector-pills">
              <button
                type="button"
                className={`lane-pill-btn ${values.lanes === 1 ? "active" : ""}`}
                onClick={() => setFieldValue("lanes", 1)}
              >
                <span className="lane-pill-title">1 dráha</span>
                <span className="lane-pill-sub">300 Kč / hod · až 8 osob</span>
              </button>
              <button
                type="button"
                className={`lane-pill-btn ${values.lanes === 2 ? "active" : ""}`}
                onClick={() => setFieldValue("lanes", 2)}
              >
                <span className="lane-pill-title">Obě 2 dráhy najednou</span>
                <span className="lane-pill-sub">600 Kč / hod · až 16 osob</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* 2. Date Selection */}
      <div className="form-section-block">
        <div className="form-section-header-row">
          <label className="form-section-label" htmlFor="date">
            2. Datum návštěvy
          </label>
          <div className="custom-date-Trigger">
            <Field
              className="form-date-native"
              name="date"
              id="date"
              type="date"
              min={todayIso}
            />
          </div>
        </div>

        <div className="quick-days-strip">
          {quickDays.map((day) => {
            const active = values.date === day.iso;
            return (
              <button
                key={day.iso}
                type="button"
                className={`quick-day-pill ${active ? "active" : ""}`}
                onClick={() => setFieldValue("date", day.iso)}
              >
                <span className="quick-day-name">{day.weekdayShort}</span>
                <span className="quick-day-num">{day.dayMonth}</span>
              </button>
            );
          })}
        </div>
        <ErrorMessage className="form-error" name="date" component="div" />
      </div>

      {/* 3. Interactive Time Availability Grid */}
      <div className="form-section-block">
        <div className="slots-header-bar">
          <div>
            <span className="form-section-label">3. Dostupnost času</span>
            <p className="slots-day-caption">
              {selectedDayDisplay} · Otevřeno {openingHoursLabel}
            </p>
          </div>

          <div className="slots-legend" aria-label="Vysvětlivky dostupnosti">
            <span className="legend-item">
              <span className="legend-dot available"></span>Volné
            </span>
            <span className="legend-item">
              <span className="legend-dot selected"></span>Vybráno
            </span>
            <span className="legend-item">
              <span className="legend-dot occupied"></span>Obsazeno
            </span>
          </div>
        </div>

        <div className={`slots-grid ${loadingSlots ? "is-loading" : ""}`}>
          {(slotsData.length > 0
            ? slotsData
            : DEFAULT_SLOT_STARTS.map((start): SlotItem => {
                const h = parseInt(start.split(":")[0], 10);
                return {
                  start,
                  end: `${String(h + 1).padStart(2, "0")}:00`,
                  label: `${start} – ${String(h + 1).padStart(2, "0")}:00`,
                  status: "available",
                  remaining: 2,
                };
              })
          ).map((slot) => {
            const isSelected = values.slots.includes(slot.start);
            const rem = slot.remaining ?? 2;
            const requiredUnits =
              values.tema === "Rezervace bowling" ? values.lanes : 1;
            const insufficientLanes =
              slot.status === "available" && rem < requiredUnits;
            const isAvailable = slot.status === "available" && !insufficientLanes;

            let availableLabel = "Volné";
            if (values.tema === "Rezervace bowling") {
              availableLabel =
                values.lanes === 2
                  ? "Volné obě dráhy"
                  : rem === 1
                  ? "Volná 1 dráha"
                  : "Volné · 2 dráhy";
            } else if (values.tema === "Rezervace ping-pong") {
              availableLabel = rem === 1 ? "Volný 1 stůl" : "Volné · 2 stoly";
            }

            const statusText = isSelected
              ? values.tema === "Rezervace bowling" && values.lanes === 2
                ? "Vybráno · 2 dráhy"
                : "Vybráno"
              : insufficientLanes
              ? "Jen 1 volná"
              : slot.status === "available"
              ? availableLabel
              : slot.status === "occupied"
              ? "Obsazeno"
              : slot.status === "past"
              ? "Uplynulo"
              : "Zavřeno";

            const effectiveStatusClass = insufficientLanes
              ? "occupied"
              : slot.status;

            return (
              <button
                key={slot.start}
                type="button"
                disabled={!isAvailable}
                onClick={() => toggleSlot(slot.start)}
                className={`slot-tile status-${effectiveStatusClass} ${
                  isSelected ? "is-selected" : ""
                }`}
              >
                <span className="slot-time">{slot.label}</span>
                <span className="slot-status">{statusText}</span>
              </button>
            );
          })}
        </div>

        {values.slots.length > 0 ? (
          <div className="selection-summary-bar">
            <div className="selection-summary-main">
              <span className="summary-label">Vybraný čas:</span>
              <strong className="summary-value">
                {formattedSelection}
                {values.tema === "Rezervace bowling"
                  ? values.lanes === 2
                    ? " · 2 dráhy"
                    : " · 1 dráha"
                  : ""}
              </strong>
            </div>
            {estimatedPrice !== null && (
              <div className="selection-summary-price">
                Orientační cena: <strong>{estimatedPrice} Kč</strong>
              </div>
            )}
          </div>
        ) : (
          <p className="slots-hint">
            Kliknutím vyberte jednu nebo více volných hodin.
          </p>
        )}

        <ErrorMessage className="form-error" name="slots" component="div" />
      </div>

      {/* 4. Contact Details */}
      <div className="form-section-block">
        <label className="form-section-label">4. Kontaktní údaje</label>
        <div className="form-grid">
          <div className="form-field-group">
            <label className="form-label" htmlFor="fullname">
              Jméno a příjmení
            </label>
            <Field
              className="form-input"
              name="fullname"
              id="fullname"
              placeholder="Jan Novák"
            />
            <ErrorMessage className="form-error" name="fullname" component="div" />
          </div>

          <div className="form-field-group">
            <label className="form-label" htmlFor="telefon">
              Telefon
            </label>
            <Field
              className="form-input tabular-input"
              name="telefon"
              id="telefon"
              type="tel"
              placeholder="+420 123 456 789"
            />
            <ErrorMessage className="form-error" name="telefon" component="div" />
          </div>

          <div className="form-field-group">
            <label className="form-label" htmlFor="email">
              E-mail
            </label>
            <Field
              className="form-input"
              name="email"
              id="email"
              type="email"
              placeholder="jan@example.cz"
            />
            <ErrorMessage className="form-error" name="email" component="div" />
          </div>

          <div className="form-field-group">
            <label className="form-label" htmlFor="osob">
              Počet osob
            </label>
            <Field
              className="form-input tabular-input"
              name="osob"
              id="osob"
              type="number"
              min="1"
              max="50"
            />
            <ErrorMessage className="form-error" name="osob" component="div" />
          </div>

          <div className="form-field-group full-width">
            <label className="form-label" htmlFor="Poznamka">
              Poznámka <span className="optional-tag">(nepovinné)</span>
            </label>
            <Field
              className="form-textarea"
              name="Poznamka"
              id="Poznamka"
              as="textarea"
              placeholder="Firemní oslava, dětské mantinely, speciální přání..."
            />
            <ErrorMessage className="form-error" name="Poznamka" component="div" />
          </div>
        </div>
      </div>

      {submitError && <div className="form-submit-banner-error">{submitError}</div>}

      {/* Footer: Consent & Submit */}
      <div className="form-footer-bar">
        <div className="form-consent-wrap">
          <div className="form-checkbox-group">
            <Field
              className="souhlas-checkbox"
              name="souhlas"
              type="checkbox"
              id="souhlas"
            />
            <label className="form-checkbox-label" htmlFor="souhlas">
              Souhlasím se{" "}
              <Link
                href="/Ochrana_udeje"
                onClick={onSaveDraft}
                className="gdpr-link"
              >
                zásadami ochrany osobních údajů
              </Link>
            </label>
          </div>
          <ErrorMessage className="form-error" name="souhlas" component="div" />
        </div>

        <button
          type="submit"
          className="form-primary-btn"
          disabled={isSubmitting}
        >
          <span>{isSubmitting ? "Odesílání..." : "Odeslat rezervaci"}</span>
          {!isSubmitting && (
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M5 12h14M13 5l7 7-7 7" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          )}
        </button>
      </div>
    </Form>
  );
}
