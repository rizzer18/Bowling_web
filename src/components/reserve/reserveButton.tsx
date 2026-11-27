import "./reserveButton.css";

export function ReserveButton({ label = "Rezervovat" }: { label?: string }) {
  return (
    <button type="button" className="reserve-button">
      <span className="button-text">{label}</span>
      <svg
        className="button-arrow"
        width="15"
        height="15"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        aria-hidden="true"
      >
        <path d="M5 12h14M13 5l7 7-7 7" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </button>
  );
}
