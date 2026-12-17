"use client";
import { Background } from "@/components/background/background";
import "./main.css";
import { Menu } from "@/components/menu/menu";
import Image from "next/image";
import Link from "next/link";
import imgLogo from "../../public/logo512.png";
import imgInterior from "../../public/IMG-20250111-WA0032.jpeg";
import imgKids from "../../public/IMG-20250111-WA0020.jpeg";
import imgPingPong from "../../public/IMG-20250111-WA0030.jpeg";
import imgHall from "../../public/IMG-20250111-WA0019.jpeg";
import { ReserveButton } from "@/components/reserve/reserveButton";
import { Cards } from "@/components/cards/cards";
import { ReserveItem } from "@/components/reserve/reservationItem";
import { DrowImages } from "@/components/drawImages/images";
import { Suspense, useEffect, useState } from "react";
import { Forma } from "@/components/form/form";
import { useRouter, useSearchParams } from "next/navigation";

function SearchHandler({
  setFormVisible,
}: {
  setFormVisible: (val: boolean) => void;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();

  useEffect(() => {
    if (searchParams.get("info") === "true") {
      setFormVisible(true);

      const newParams = new URLSearchParams(searchParams);
      newParams.set("info", "false");
      router.replace(`?${newParams.toString()}`);
    }
  }, [searchParams, setFormVisible, router]);

  return null;
}

export default function Home() {
  const [width, setWidth] = useState<number>(0);
  const [formVisible, setFormVisible] = useState<boolean>(false);
  const [selectedTema, setSelectedTema] = useState<string | undefined>(
    undefined
  );
  const [isWeekendToday, setIsWeekendToday] = useState<boolean | null>(null);

  useEffect(() => {
    setWidth(window.innerWidth);
    const day = new Date().getDay();
    setIsWeekendToday(day === 5 || day === 6 || day === 0);

    const handleResize = () => setWidth(window.innerWidth);
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  useEffect(() => {
    if (formVisible) {
      document.body.classList.add("modal-open");
    } else {
      document.body.classList.remove("modal-open");
    }
    return () => document.body.classList.remove("modal-open");
  }, [formVisible]);

  const openReservation = (tema?: string) => {
    setSelectedTema(tema);
    setFormVisible(true);
  };

  return (
    <div className="page-shell">
      <Background />
      <Suspense fallback={null}>
        <SearchHandler setFormVisible={setFormVisible} />
      </Suspense>

      {formVisible && (
        <Forma
          width={width}
          initialTema={selectedTema}
          onClose={() => setFormVisible(false)}
        />
      )}

      <main className="main-container">
        {/* Sticky Navigation Header */}
        <header className="site-header">
          <a href="#" className="logo-link">
            <Image
              className="logo-img"
              src={imgLogo}
              alt="Bowlingový Club SV Logo"
              width={42}
              height={42}
              quality={95}
            />
            <div className="brand-wordmark">
              <span className="brand-name">Bowlingový Club SV</span>
              <span className="brand-location">Týniště nad Orlicí</span>
            </div>
          </a>

          <Menu />

          <div className="reservation-info-container">
            <div className="phone-badge">
              <span className="phone-badge-label">Rezervace</span>
              <a href="tel:+420607496833">+420 607 496 833</a>
            </div>

            <div onClick={() => openReservation()}>
              <ReserveButton />
            </div>
          </div>
        </header>

        {/* Hero Section */}
        <section className="hero-section">
          <div className="hero-eyebrow-pill">
            <span className="status-dot" aria-hidden="true"></span>
            <span>BOWLINGOVÝ CLUB SV · TÝNIŠTĚ NAD ORLICÍ</span>
          </div>

          <h1 className="hero-title text-tonal">
            Prostor pro hru, setkání a nezapomenutelné akce.
          </h1>

          <p className="hero-subheading">
            Dvě profesionální bowlingové dráhy, stolní tenis, bar a komorní
            společenský sál pro rodinná setkání, oslavy i firemní večery.
          </p>

          <div className="hero-actions">
            <div onClick={() => openReservation("Rezervace bowling")}>
              <ReserveButton label="Rezervovat termín" />
            </div>
            <a href="#jakto" className="hero-secondary-btn">
              Prohlédnout prostory
            </a>
          </div>

          <div className="hero-metrics-strip">
            <div className="metric-cell">
              <span className="metric-value">02</span>
              <span className="metric-label">Profesionální dráhy</span>
            </div>
            <div className="metric-cell">
              <span className="metric-value">300 Kč</span>
              <span className="metric-label">1 hodina bowlingu</span>
            </div>
            <div className="metric-cell">
              <span className="metric-value">02</span>
              <span className="metric-label">Ping-pongové stoly</span>
            </div>
            <div className="metric-cell">
              <span className="metric-value">50</span>
              <span className="metric-label">Míst pro soukromé akce</span>
            </div>
          </div>
        </section>

        <hr className="section-divider" />

        {/* About / Why Us Section */}
        <section className="why-us-section" id="oklubu">
          <div className="why-us-image-container">
            <div className="why-us-image-card">
              <Image
                src={imgInterior}
                alt="Bowlingový Club SV Interiér"
                quality={95}
                sizes="(max-width: 1024px) 100vw, 50vw"
                priority
              />
              <div className="why-us-image-overlay-badge">
                <div className="badge-indicator" aria-hidden="true">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7">
                    <path d="M12 2l2.9 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l7.1-1.01L12 2z" strokeLinejoin="round" />
                  </svg>
                </div>
                <div className="badge-text-group">
                  <span className="badge-title">1 000+ spokojených hostů</span>
                  <span className="badge-sub">Ověřená klubová atmosféra</span>
                </div>
              </div>
            </div>
          </div>

          <div className="why-us-right">
            <div className="section-header-block left-align">
              <span className="section-badge">O NAŠEM KLUBU</span>
              <h2 className="section-title">Proč si vybrat právě nás</h2>
            </div>

            <div className="why-us-cards">
              <div className="why-us-card glass-card">
                <div className="why-us-card-num">01</div>
                <div className="why-us-card-icon" aria-hidden="true">
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
                    <circle cx="12" cy="12" r="9" />
                    <path d="M12 7v5l3 3" strokeLinecap="round" />
                  </svg>
                </div>
                <div className="why-us-card-content">
                  <h4>Tradice a osobní přístup</h4>
                  <p>
                    Moderní bowlingový klub v Týništi nad Orlicí, kde dbáme na
                    pohodlí každého hosta a precizní servis.
                  </p>
                </div>
              </div>

              <div className="why-us-card glass-card">
                <div className="why-us-card-num">02</div>
                <div className="why-us-card-icon" aria-hidden="true">
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
                    <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" strokeLinecap="round" />
                    <circle cx="9" cy="7" r="4" />
                    <path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" strokeLinecap="round" />
                  </svg>
                </div>
                <div className="why-us-card-content">
                  <h4>Více než 1 000 spokojených návštěvníků</h4>
                  <p>
                    Stovky úspěšně uspořádaných turnajů, rodinných oslav i
                    firemních setkání se stálými klienty.
                  </p>
                </div>
              </div>

              <div className="why-us-card glass-card">
                <div className="why-us-card-num">03</div>
                <div className="why-us-card-icon" aria-hidden="true">
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
                    <rect x="3" y="4" width="18" height="18" rx="3" />
                    <path d="M16 2v4M8 2v4M3 10h18M9 15l2 2 4-4" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </div>
                <div className="why-us-card-content">
                  <h4>Rychlá online rezervace</h4>
                  <p>
                    Termín si pohodlně vyžádáte přes online formulář a my vám jej
                    obratem potvrdíme telefonicky.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <hr className="section-divider" />

        {/* Services / Offerings */}
        <section className="services-section">
          <div className="section-header-block">
            <span className="section-badge">NAŠE NABÍDKA</span>
            <h2 className="section-title">Co všechno u nás najdete</h2>
          </div>
          <Cards onReserve={(tema) => openReservation(tema)} />
        </section>

        <hr className="section-divider" />

        {/* Pricing Section */}
        <section className="pricing-section" id="cenni">
          <div className="section-header-block">
            <span className="section-badge">TRANSPARENTNÍ CENÍK</span>
            <h2 className="section-title">Ceník bowlingu</h2>
          </div>

          <div className="pricing-showcase glass-card">
            <div className="pricing-left">
              <span className="pricing-eyebrow">JEDNOTNÁ SAZBA ZA DRÁHU</span>
              <div className="pricing-price-row">
                <span className="pricing-amount">300 Kč</span>
                <span className="pricing-unit">/ 1 hodina hry</span>
              </div>
              <p className="pricing-note">
                Minimální délka rezervace je 1 hodina. Cena platí za celou dráhu
                bez ohledu na počet hráčů (maximálně 8 osob na dráze).
              </p>

              <ul className="pricing-perks">
                <li>Až 8 hráčů na jedné dráze za jednotnou cenu</li>
                <li>Možnost rezervace na jednu i více hodin</li>
                <li>Kompletní barové zázemí a občerstvení přímo u drah</li>
              </ul>
            </div>

            <div className="pricing-right">
              <div className="pricing-availability-box">
                <span className="availability-box-label">DOSTUPNOST REZERVACÍ</span>
                <div className="availability-mini-row">
                  <span>Pondělí – Čtvrtek</span>
                  <strong>15:00 – 21:00</strong>
                </div>
                <div className="availability-mini-row">
                  <span>Pátek – Neděle</span>
                  <strong>15:00 – 23:00</strong>
                </div>
                <button
                  type="button"
                  className="pricing-cta-btn"
                  onClick={() => openReservation("Rezervace bowling")}
                >
                  <span>Rezervovat dráhu online</span>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M5 12h14M13 5l7 7-7 7" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </button>
              </div>
            </div>
          </div>

          <div onClick={() => openReservation("Rezervace bowling")}>
            <ReserveItem txt="Chcete si rezervovat bowlingovou dráhu?" />
          </div>
        </section>

        <hr className="section-divider" />

        {/* Photo Gallery */}
        <section className="gallery-section" id="jakto">
          <div className="section-header-block">
            <span className="section-badge">FOTOGALERIE</span>
            <h2 className="section-title">Jak to u nás vypadá</h2>
          </div>
          <DrowImages />
        </section>

        <hr className="section-divider" />

        {/* Highlights Section */}
        <section className="highlights-section">
          <div className="section-header-block">
            <span className="section-badge">ZÁZEMÍ & KOMFORT</span>
            <h2 className="section-title">Prostory promyšlené do detailu</h2>
          </div>

          <div className="highlights-grid">
            <article className="highlight-card glass-card">
              <div className="highlight-img-wrap">
                <Image
                  src={imgHall}
                  alt="Prostorné sály"
                  className="highlight-card-img"
                  quality={95}
                  sizes="(max-width: 1024px) 100vw, 33vw"
                />
              </div>
              <div className="highlight-card-body">
                <span className="highlight-tag">SPOLEČENSKÝ SÁL</span>
                <h3 className="highlight-title">Firemní akce & oslavy</h3>
                <p>
                  Velkorysé stoly pro firemní večírky, narozeniny a rodinná
                  setkání včetně možnosti využití projektoru.
                </p>
              </div>
            </article>

            <article className="highlight-card glass-card">
              <div className="highlight-img-wrap">
                <Image
                  src={imgKids}
                  alt="Dětský koutek"
                  className="highlight-card-img"
                  quality={95}
                  sizes="(max-width: 1024px) 100vw, 33vw"
                />
              </div>
              <div className="highlight-card-body">
                <span className="highlight-tag">RODINNÉ ZÁZEMÍ</span>
                <h3 className="highlight-title">Vybavený dětský koutek</h3>
                <p>
                  Pro pohodlí rodičů i radost nejmenších je připraven bezpečný
                  dětský koutek s pestrou nabídkou hraček a stavebnic.
                </p>
              </div>
            </article>

            <article className="highlight-card glass-card">
              <div className="highlight-img-wrap">
                <Image
                  src={imgPingPong}
                  alt="Ping pong stoly"
                  className="highlight-card-img"
                  quality={95}
                  sizes="(max-width: 1024px) 100vw, 33vw"
                />
              </div>
              <div className="highlight-card-body">
                <span className="highlight-tag">AKTIVNÍ ODPOČINEK</span>
                <h3 className="highlight-title">Dva stoly na stolní tenis</h3>
                <p>
                  Kromě samotného bowlingu jsou hostům k dispozici dva kvalitní
                  ping-pongové stoly pro dynamickou hru s přáteli.
                </p>
              </div>
            </article>
          </div>
        </section>

        <hr className="section-divider" />

        {/* Opening Hours */}
        <section className="hours-section" id="oter">
          <div className="section-header-block">
            <span className="section-badge">KDY NÁS NAVŠTÍVIT</span>
            <h2 className="section-title">Otevírací doba</h2>
          </div>

          <div className="hours-card glass-card">
            <div
              className={`hours-row ${
                isWeekendToday === false ? "is-today" : ""
              }`}
            >
              <div className="hours-day-group">
                <span className="hours-day">Pondělí – Čtvrtek</span>
                {isWeekendToday === false && (
                  <span className="today-pill">Dnes</span>
                )}
              </div>
              <span className="hours-time">15:00 – 21:00</span>
            </div>

            <div
              className={`hours-row ${
                isWeekendToday === true ? "is-today" : ""
              }`}
            >
              <div className="hours-day-group">
                <span className="hours-day">Pátek – Neděle</span>
                {isWeekendToday === true && (
                  <span className="today-pill">Dnes</span>
                )}
              </div>
              <span className="hours-time">15:00 – 23:00</span>
            </div>
          </div>

          <div onClick={() => openReservation()}>
            <ReserveItem txt="Chcete si u nás užít večer naplno?" />
          </div>
        </section>

        {/* Footer & Contacts */}
        <footer className="footer-section" id="AAA">
          <div className="footer-info-card glass-card">
            <div className="footer-brand-row">
              <Image
                src={imgLogo}
                alt="Bowlingový Club SV"
                width={38}
                height={38}
                quality={95}
                className="footer-logo"
              />
              <div>
                <div className="footer-brand-title">Bowlingový Club SV</div>
                <div className="footer-brand-sub">Týniště nad Orlicí</div>
              </div>
            </div>

            <div className="footer-details-grid">
              <div className="footer-block">
                <h3>Telefonické rezervace</h3>
                <a href="tel:+420607496833" className="footer-tel">
                  +420 607 496 833
                </a>
              </div>

              <div className="footer-block">
                <h3>Adresa klubu</h3>
                <p>Nádražní 486, 517 21 Týniště nad Orlicí</p>
              </div>
            </div>

            <div className="footer-bottom-links">
              <div className="footer-socials">
                <a
                  href="https://www.instagram.com/bowlingovyklub/"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Instagram ↗
                </a>
                <a
                  href="https://www.facebook.com/people/Bowlingov%C3%BD-Club-SV/61552814855837/?locale=cs_CZ#"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Facebook ↗
                </a>
              </div>
              <Link href="/Ochrana_udeje" className="footer-legal-link">
                Ochrana osobních údajů
              </Link>
            </div>
          </div>

          <div className="map-container">
            <iframe
              src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d2564.2763584839366!2d16.0724973!3d50.1545601!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x470e9f845d787b9b%3A0x6f78967c2521c37!2sN%C3%A1dra%C5%BEn%C3%AD%20486%2C%20517%2021%20T%C3%BDni%C5%A1t%C4%9B%20nad%20Orlic%C3%AD!5e0!3m2!1sen!2sus!4v1680000000000!5m2!1sen!2sus"
              loading="lazy"
              title="Bowlingový Club SV adresa v Google Maps"
            ></iframe>
          </div>
        </footer>
      </main>
    </div>
  );
}
