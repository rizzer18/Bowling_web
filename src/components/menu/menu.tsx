"use client";
import { data } from "./menu-date";
import "./menu.css";
import { useState } from "react";

export function Menu() {
  const [showMenu, setShowMenu] = useState<boolean>(false);

  return (
    <nav className="navigation" aria-label="Hlavní navigace">
      {/* Desktop Menu */}
      <ul className="container-navigation-items">
        {data.map((e, i) => (
          <li className="navigation-item" key={i}>
            <a href={e.id}>{e.name}</a>
          </li>
        ))}
      </ul>

      {/* Mobile Menu Toggle Button */}
      <button
        type="button"
        className="mobile-menu-toggle"
        onClick={() => setShowMenu(!showMenu)}
        aria-label={showMenu ? "Zavřít menu" : "Otevřít menu"}
        aria-expanded={showMenu}
      >
        {showMenu ? (
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
            <path d="M18 6L6 18M6 6l12 12" strokeLinecap="round" />
          </svg>
        ) : (
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
            <path d="M4 8h16M4 16h16" strokeLinecap="round" />
          </svg>
        )}
      </button>

      {/* Mobile Drawer Modal */}
      {showMenu && (
        <div className="phone-menu-overlay" onClick={() => setShowMenu(false)}>
          <div className="phone-menu-card" onClick={(e) => e.stopPropagation()}>
            <div className="phone-menu-header">
              <span className="phone-menu-title">NAVIGACE</span>
              <button
                type="button"
                className="phone-menu-close"
                onClick={() => setShowMenu(false)}
                aria-label="Zavřít navigaci"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <path d="M18 6L6 18M6 6l12 12" strokeLinecap="round" />
                </svg>
              </button>
            </div>
            <ul className="phone-menu-ul">
              {data.map((e, i) => (
                <li className="phone-navigation-item" key={i}>
                  <a href={e.id} onClick={() => setShowMenu(false)}>
                    <span>{e.name}</span>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                      <path d="M7 17L17 7M7 7h10v10" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </nav>
  );
}
