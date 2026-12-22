import React, { useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function HeroDoorsOpen({ contests = [], trackCount = 0 }) {
  const { site_config } = useAuth();
  const cfg = site_config || {};
  const siteTitle = cfg.site_title || "Dr. M I Patwari National Fest 2027";
  const doorsSuffix = cfg.hero_doors_suffix || "One National Stage.";
  const doorsCta = cfg.hero_doors_cta || "View all segments";
  const pinRef = useRef(null);
  const tilesRef = useRef(null);

  const totalPool = contests.reduce((acc, c) => acc + (c.prize_pool || 0), 0);

  useEffect(() => {
    const doorsPin = pinRef.current;
    const doorsTiles = tilesRef.current;
    if (!doorsPin || !doorsTiles) return;

    const prefersReduced =
      window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const clamp01 = (x) => Math.min(1, Math.max(0, x));
    const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
    let ticking = false;

    const updateDoors = () => {
      ticking = false;
      const total = doorsPin.offsetHeight - window.innerHeight;
      if (prefersReduced || total <= 0) {
        doorsPin.style.setProperty("--open", "1");
        doorsPin.style.setProperty("--bar", "1");
        doorsTiles.style.setProperty("--tiles", "1");
        return;
      }
      const p = clamp01(-doorsPin.getBoundingClientRect().top / total);
      doorsPin.style.setProperty("--open", easeInOutCubic(clamp01(p / 0.45)).toFixed(4));
      doorsTiles.style.setProperty("--tiles", clamp01((p - 0.4) / 0.32).toFixed(4));
      doorsPin.style.setProperty("--bar", easeInOutCubic(clamp01((p - 0.7) / 0.22)).toFixed(4));
    };

    const requestDoors = () => {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(updateDoors);
      }
    };

    window.addEventListener("scroll", requestDoors, { passive: true });
    window.addEventListener("resize", requestDoors);
    updateDoors();

    return () => {
      window.removeEventListener("scroll", requestDoors);
      window.removeEventListener("resize", requestDoors);
    };
  }, [contests.length]);

  return (
    <section className="doors-pin" id="doorsPin" ref={pinRef} aria-label={siteTitle}>
      <div className="doors-sticky" id="doorsSticky">
        <h1 className="doors-words" aria-label={`${trackCount} segments. ${doorsSuffix}`}>
          <span className="doors-w doors-w1" aria-hidden="true">
            {trackCount} Segments.
          </span>
          <span className="doors-w doors-w2" aria-hidden="true">
            {doorsSuffix}
          </span>
        </h1>
        <div className="doors-line" aria-hidden="true" />

        <div className="doors-media" aria-hidden="true">
          <div className="doors-fx">
            <i />
            <i />
            <i />
          </div>
        </div>

        <div className="doors-tiles" id="doorsTiles" ref={tilesRef} aria-label="Competition lineup">
          {contests.map((c, idx) => (
            <Link key={c.id} to={`/contests/${c.slug}/`} className="doors-tile" style={{ "--i": idx }}>
              <h3>{c.title}</h3>
              <small>{c.team_label}</small>
              <div className="doors-pz">
                <b>&#2547;</b>
                {Number(c.prize_pool || 0).toLocaleString()}
              </div>
            </Link>
          ))}
        </div>

        <div className="doors-bar">
          <div>
            <span className="doors-flag">&#2547;{totalPool.toLocaleString()} prize pool</span>
            <h2>{siteTitle}</h2>
          </div>
          <div className="doors-cta-box">
            <a className="doors-btn" href="#heading-segments">
              {doorsCta} <span>&rarr;</span>
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
