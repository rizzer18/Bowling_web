"use client";
import Image from "next/image";
import "./images.css";
import { useState } from "react";
import { Slider } from "../slider/slider";

interface GalleryPhoto {
  path: string;
  index: number;
  title: string;
  category: "Bowling" | "Prostory" | "Zábava" | "Bar";
}

const data: GalleryPhoto[] = [
  {
    path: "/IMG-20250111-WA0017.jpeg",
    index: 0,
    title: "Bowlingové dráhy SV",
    category: "Bowling",
  },
  {
    path: "/IMG-20250111-WA0018.jpeg",
    index: 1,
    title: "Prostorný sál pro akce",
    category: "Prostory",
  },
  {
    path: "/IMG-20250111-WA0019.jpeg",
    index: 2,
    title: "Velké stoly pro oslavy",
    category: "Prostory",
  },
  {
    path: "/IMG-20250111-WA0020.jpeg",
    index: 3,
    title: "Dětský koutek",
    category: "Zábava",
  },
  {
    path: "/IMG-20250111-WA0022.jpeg",
    index: 4,
    title: "Klubové zázemí",
    category: "Bowling",
  },
  {
    path: "/IMG-20250111-WA0024.jpeg",
    index: 5,
    title: "Bar & Posezení",
    category: "Bar",
  },
  {
    path: "/IMG-20250111-WA0026.jpeg",
    index: 6,
    title: "Společenská zóna",
    category: "Prostory",
  },
  {
    path: "/IMG-20250111-WA0027.jpeg",
    index: 7,
    title: "Barový pult",
    category: "Bar",
  },
  {
    path: "/IMG-20250111-WA0028.jpeg",
    index: 8,
    title: "Exteriér klubu",
    category: "Prostory",
  },
  {
    path: "/IMG-20250111-WA0030.jpeg",
    index: 9,
    title: "Stolní tenis",
    category: "Zábava",
  },
  {
    path: "/IMG-20250111-WA0032.jpeg",
    index: 10,
    title: "Pohled na dráhy",
    category: "Bowling",
  },
  {
    path: "/5215587291475152473_120.jpg",
    index: 11,
    title: "Večerní atmosféra v klubu",
    category: "Bowling",
  },
];

const categories = ["Vše", "Bowling", "Prostory", "Zábava", "Bar"];

export function DrowImages() {
  const [visible, setVisible] = useState<boolean>(false);
  const [valueIndex, setValueIndex] = useState<number>(0);
  const [activeCategory, setActiveCategory] = useState<string>("Vše");

  function openSlider(index: number) {
    setValueIndex(index);
    setVisible(true);
  }

  function closeSlider() {
    setVisible(false);
  }

  const filteredData =
    activeCategory === "Vše"
      ? data
      : data.filter((item) => item.category === activeCategory);

      
  return (
    <div className="gallery-container">
      {/* Segmented Monochrome Filter Tabs */}
      <div className="gallery-filter-wrap">
        <div className="gallery-filter-tabs" role="tablist">
          {categories.map((cat) => {
            const count =
              cat === "Vše"
                ? data.length
                : data.filter((d) => d.category === cat).length;
            return (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={activeCategory === cat}
                className={`gallery-filter-btn ${
                  activeCategory === cat ? "active" : ""
                }`}
                onClick={() => setActiveCategory(cat)}
              >
                <span>{cat}</span>
                <span className="filter-count">{count}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Lightbox Slider */}
      {visible && (
        <Slider
          data={data}
          index={valueIndex}
          visible={visible}
          slider={closeSlider}
        />
      )}

      {/* Bento Grid */}
      <div
        className={`bento-gallery-grid ${
          activeCategory === "Vše" ? "is-bento" : ""
        }`}
      >
        {filteredData.map((e, idx) => {
          const isFeaturedBento =
            activeCategory === "Vše" &&
            (idx === 0 || idx === filteredData.length - 1);
          return (
            <div
              key={e.path}
              onClick={() => openSlider(e.index)}
              className="gallery-item"
            >
              <Image
                className="building-image"
                src={e.path}
                fill
                quality={95}
                sizes={
                  isFeaturedBento
                    ? "(max-width: 640px) 100vw, (max-width: 1024px) 33vw, 50vw"
                    : "(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                }
                alt={e.title}
              />

            <div className="gallery-item-overlay">
              <span className="gallery-badge">{e.category}</span>
              <div className="gallery-item-footer">
                <span className="gallery-item-title">{e.title}</span>
                <div className="gallery-zoom-icon" aria-hidden="true">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                    <path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </div>
              </div>
            </div>
          </div>
          );
        })}
      </div>
    </div>
  );
}
