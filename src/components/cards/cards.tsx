import { ReactNode } from "react";
import "./cards.css";

interface OfferingItem {
  id: string;
  indexLabel: string;
  title: string;
  badge: string;
  text: string;
  tema: string;
  cta: string;
  icon: ReactNode;
}

const data: OfferingItem[] = [
  {
    id: "bowling",
    indexLabel: "01",
    title: "Bowlingové dráhy",
    badge: "2 dráhy · až 8 osob",
    text: "Dvě profesionální bowlingové dráhy s komorní atmosférou pro přátelské zápasy, rodinnou hru i menší turnaje.",
    tema: "Rezervace bowling",
    cta: "Rezervovat dráhu",
    icon: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
        <circle cx="12" cy="12" r="9" />
        <circle cx="10" cy="9.5" r="1" fill="currentColor" />
        <circle cx="14" cy="9.5" r="1" fill="currentColor" />
        <circle cx="12" cy="13" r="1" fill="currentColor" />
      </svg>
    ),
  },
  {
    id: "events",
    indexLabel: "02",
    title: "Oslavy & Společenské akce",
    badge: "Sál · bar · projektor",
    text: "Prostorné sezení, barové zázemí a doprovodné společenské hry pro narozeninové oslavy, teambuildingy a setkání.",
    tema: "Rezervace stolu",
    cta: "Rezervovat stůl",
    icon: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
        <path d="M8 21h8M12 15v6M6 3h12l-1.5 7.5a4.5 4.5 0 0 1-9 0L6 3z" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    id: "pingpong",
    indexLabel: "03",
    title: "Stolní tenis",
    badge: "2 ping-pong stoly",
    text: "Dva kvalitní stoly na ping-pong připravené pro aktivní odpočinek, rychlé čtyřhry nebo doplnění bowlingového večera.",
    tema: "Rezervace ping-pong",
    cta: "Rezervovat stůl na hru",
    icon: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
        <circle cx="10.5" cy="10.5" r="6.5" />
        <path d="M15.2 15.2L20 20" strokeLinecap="round" strokeWidth="2" />
        <circle cx="18.5" cy="6.5" r="2" />
      </svg>
    ),
  },
];

export function Cards({
  onReserve,
}: {
  onReserve?: (tema?: string) => void;
}) {
  return (
    <div className="cards-grid">
      {data.map((item) => (
        <article
          className="offering-card glass-card"
          key={item.id}
          onClick={() => onReserve?.(item.tema)}
        >
          <div className="offering-card-header">
            <div className="offering-icon-box" aria-hidden="true">
              {item.icon}
            </div>
            <span className="offering-badge">{item.badge}</span>
          </div>

          <h3 className="offering-title">{item.title}</h3>
          <p className="offering-text">{item.text}</p>

          <div className="offering-footer">
            <button
              type="button"
              className="offering-link-btn"
              onClick={(e) => {
                e.stopPropagation();
                onReserve?.(item.tema);
              }}
            >
              <span>{item.cta}</span>
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                <path d="M5 12h14M13 5l7 7-7 7" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
            <span className="offering-index">{item.indexLabel}</span>
          </div>
        </article>
      ))}
    </div>
  );
}
