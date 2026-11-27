import { ReserveButton } from "./reserveButton";
import "./reservationItem.css";

export function ReserveItem(props: { txt: string }) {
  return (
    <div className="reservation-item glass-card">
      <div className="reservation-item-left">
        <div className="reservation-icon-badge" aria-hidden="true">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7">
            <rect x="3" y="4" width="18" height="18" rx="3" />
            <path d="M16 2v4M8 2v4M3 10h18" strokeLinecap="round" />
          </svg>
        </div>
        <div className="reservation-item-copy">
          <h3 className="reservation-item-title">{props.txt}</h3>
          <p className="reservation-item-sub">
            Online výběr volného času nebo okamžitá telefonická domluva
          </p>
        </div>
      </div>

      <div className="telefon-or-reserve">
        <a
          href="tel:+420607496833"
          className="tel-pill"
          onClick={(e) => e.stopPropagation()}
        >
          +420 607 496 833
        </a>
        <span className="or-tag">nebo</span>
        <ReserveButton label="Vybrat termín" />
      </div>
    </div>
  );
}
