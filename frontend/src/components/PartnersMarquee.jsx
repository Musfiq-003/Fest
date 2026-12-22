import React, { useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const ROW_SPEEDS = [48, 44, 40, 36];

function acronymOf(name) {
  const words = String(name || "")
    .replace(/[^A-Za-z ]/g, " ")
    .split(/\s+/)
    .filter((w) => w && !/^(of|the|and|diu)$/i.test(w));
  const ac = words.find((w) => w.length >= 3 && w.length <= 4 && w === w.toUpperCase());
  if (ac) return ac;
  return words.slice(0, 2).map((w) => w[0]).join("").toUpperCase() || String(name || "DI").slice(0, 2).toUpperCase();
}

export default function PartnersMarquee({ sponsorSections = [], clubPartners = [] }) {
  const { site_config } = useAuth();
  const cfg = site_config || {};
  const sectionRef = useRef(null);

  const nonEmptySections = sponsorSections.filter((ss) => ss.sponsors && ss.sponsors.length > 0);

  useEffect(() => {
    const partnersSection = sectionRef.current;
    if (!partnersSection) return;

    const rows = Array.from(partnersSection.querySelectorAll(".partners-row"))
      .map((row) => {
        const rail = row.querySelector(".partners-rail");
        const track = row.querySelector(".partners-track");
        const baseTiles = track ? Array.from(track.children).map((node) => node.cloneNode(true)) : [];
        const speed = parseFloat(row.getAttribute("data-marquee-speed") || "42") || 42;
        return { rail, track, baseTiles, speed };
      })
      .filter((r) => r.rail && r.track && r.baseTiles.length > 0);

    const buildMarquee = () => {
      rows.forEach(({ rail, track, baseTiles, speed }) => {
        track.innerHTML = "";
        const probe = document.createElement("div");
        probe.style.cssText = "display:flex;width:max-content;position:absolute;visibility:hidden;pointer-events:none;";
        rail.appendChild(probe);

        let repeatCount = 0;
        do {
          baseTiles.forEach((t) => probe.appendChild(t.cloneNode(true)));
          repeatCount += 1;
        } while (probe.scrollWidth < rail.clientWidth * 1.15 && repeatCount < 12);

        const halfWidth = probe.scrollWidth || baseTiles.length * 220;
        probe.remove();

        for (let k = 0; k < 2; k += 1) {
          for (let r = 0; r < repeatCount; r += 1) {
            baseTiles.forEach((t) => {
              const clone = t.cloneNode(true);
              if (k === 1) {
                clone.setAttribute("aria-hidden", "true");
                clone.tabIndex = -1;
              }
              track.appendChild(clone);
            });
          }
        }
        track.style.setProperty("--dur", `${(halfWidth / speed).toFixed(1)}s`);
      });
    };

    buildMarquee();
    let timer = null;
    const onResize = () => {
      clearTimeout(timer);
      timer = setTimeout(buildMarquee, 250);
    };
    window.addEventListener("resize", onResize);
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(buildMarquee);
    }

    return () => {
      clearTimeout(timer);
      window.removeEventListener("resize", onResize);
    };
  }, [nonEmptySections.length, clubPartners.length]);

  if (!nonEmptySections.length && !clubPartners.length) {
    return null;
  }

  return (
    <section className="partners-band bg-poster" id="partnersSection" ref={sectionRef} aria-labelledby="heading-partners">
      <div className="partners-head reveal-item">
        <h2 id="heading-partners">
          {cfg.partners_heading_prefix || "Partners"} <span>{cfg.partners_heading_accent || "& Sponsors"}</span>
        </h2>
        <div className="partners-head-aside">
          <p>{cfg.partners_subtext || "The clubs, departments and companies that make the national stage possible."}</p>
          <Link to="/club-partner/" className="btn btn-hoarding btn-mobile-full">
            {cfg.partners_cta_label || "Become a Club Partner"} &rarr;
          </Link>
        </div>
      </div>

      <div className="partners-rows">
        {nonEmptySections.map((ss, idx) => (
          <div
            key={ss.id}
            className={`partners-row${idx % 2 === 1 ? " is-rev" : ""} reveal-item`}
            data-marquee-speed={ROW_SPEEDS[idx % 4]}
          >
            <div className="partners-label">
              <b>{ss.title}</b>
              <i />
              <em>
                {ss.sponsors.length} {ss.sponsors.length === 1 ? "partner" : "partners"}
              </em>
            </div>
            <div className="partners-rail" role="group" aria-label={ss.title}>
              <div className="partners-track">
                {ss.sponsors.map((sp) =>
                  sp.website ? (
                    <a key={sp.id} href={sp.website} target="_blank" rel="noopener" className="partners-tile">
                      <div className="partners-logo">
                        {sp.logo ? <img src={sp.logo} alt="" loading="lazy" /> : <span>{acronymOf(sp.name)}</span>}
                      </div>
                      <div className="partners-name">{sp.name}</div>
                    </a>
                  ) : (
                    <div key={sp.id} className="partners-tile" tabIndex={0}>
                      <div className="partners-logo">
                        {sp.logo ? <img src={sp.logo} alt="" loading="lazy" /> : <span>{acronymOf(sp.name)}</span>}
                      </div>
                      <div className="partners-name">{sp.name}</div>
                    </div>
                  )
                )}
              </div>
            </div>
          </div>
        ))}

        {clubPartners.length > 0 && (
          <div
            className={`partners-row${nonEmptySections.length % 2 === 1 ? " is-rev" : ""} reveal-item`}
            data-marquee-speed="42"
          >
            <div className="partners-label">
              <b>Approved Club Partners</b>
              <i />
              <em>
                {clubPartners.length} {clubPartners.length === 1 ? "partner" : "partners"}
              </em>
            </div>
            <div className="partners-rail" role="group" aria-label="Approved Club Partners">
              <div className="partners-track">
                {clubPartners.map((cp) => (
                  <div key={cp.id} className="partners-tile" tabIndex={0}>
                    <div className="partners-logo">
                      {cp.logo ? <img src={cp.logo} alt="" loading="lazy" /> : <span>{acronymOf(cp.club_name)}</span>}
                    </div>
                    <div className="partners-name">{cp.club_name}</div>
                    {cp.university_name && <div className="partners-desc">{cp.university_name}</div>}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
