import "./background.css";

export function Background() {
  return (
    <div className="ambient-background" aria-hidden="true">
      <div className="tonal-spotlight tonal-top"></div>
      <div className="tonal-spotlight tonal-mid"></div>
      <div className="bg-grid-overlay"></div>
    </div>
  );
}
