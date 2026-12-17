"use client";
import { useEffect, useMemo, useState } from "react";
import { Formik, Form, Field, ErrorMessage } from "formik";
import { object, string, boolean, number } from "yup";
import "./form.css";
import axios from "axios";
import { MailSend } from "@/interfaces/mailSend";
import Link from "next/link";

interface DayQuickOption {
  iso: string;
  weekdayShort: string;
  dayMonth: string;
  isToday: boolean;
}

const CZECH_DAYS_SHORT = ["Ne", "Po", "Út", "St", "Čt", "Pá", "So"];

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

  const [submitStatus, setSubmitStatus] = useState<{
    type: "idle" | "success" | "error";
    message?: string;
    summary?: { tema: string; date: string };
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
              Brzy se vám ozveme telefonicky pro finální potvrzení termínu a času.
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
                Vyberte termín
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
                tema: (() => {
                  const candidate =
                    props.initialTema ||
                    getSavedValue("tema", "Rezervace bowling");
                  return RESERVATION_TYPES.some((t) => t.value === candidate)
                    ? candidate
                    : "Rezervace bowling";
                })(),
                lanes:
                  parseInt(getSavedValue("lanes", "1"), 10) === 2 ? 2 : 1,
                date: getSavedValue("date", todayIso) >= todayIso
                  ? getSavedValue("date", todayIso)
                  : todayIso,
                osob: parseInt(getSavedValue("osob", "2"), 10) || 2,
                Poznamka: getSavedValue("Poznamka", ""),
                souhlas: false,
              }}
              validationSchema={validation}
              onSubmit={async (values, { setSubmitting }) => {
                setSubmitStatus({ type: "idle" });
                const activeLanes =
                  values.tema === "Rezervace bowling" ? values.lanes : 1;
                const payload: MailSend = {
                  fullname: values.fullname,
                  email: values.email,
                  telefon: values.telefon,
                  tema: values.tema,
                  lanes: activeLanes,
                  date: values.date,
                  time: "Čas k upřesnění telefonicky",
                  slots: [],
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
    osob: number;
    Poznamka: string;
    souhlas: boolean;
  };
  isSubmitting: boolean;
  setFieldValue: (field: string, value: unknown, shouldValidate?: boolean) => void;
  todayIso: string;
  quickDays: DayQuickOption[];
  submitError?: string;
  onSaveDraft: () => void;
}) {
  const {
    values,
    isSubmitting,
    setFieldValue,
    todayIso,
    quickDays,
    submitError,
    onSaveDraft,
  } = props;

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

      {/* 3. Contact Details */}
      <div className="form-section-block">
        <label className="form-section-label">3. Kontaktní údaje</label>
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
