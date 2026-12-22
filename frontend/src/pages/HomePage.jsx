import React, { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { apiGetCached, getCachedSnapshot } from "../api";
import HeroDoorsOpen from "../components/HeroDoorsOpen";
import HeroTicketRing from "../components/HeroTicketRing";
import PartnersMarquee from "../components/PartnersMarquee";
import VenueLocation from "../components/VenueLocation";
import { useRevealObserver } from "../utils/reveal";

export default function HomePage() {
  const [data, setData] = useState(() => getCachedSnapshot("/api/home/"));
  const [loadError, setLoadError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [activeWeekCol, setActiveWeekCol] = useState(0);
  const stmtBandRef = useRef(null);
  const stmtLeftRef = useRef(null);
  const stmtRightRef = useRef(null);
  const capacitySectionRef = useRef(null);

  useEffect(() => {
    let active = true;
    setLoadError("");
    apiGetCached("/api/home/")
      .then((res) => {
        if (active) setData(res);
      })
      .catch((err) => {
        if (active && !getCachedSnapshot("/api/home/")) {
          setLoadError(err.message || "Unable to load fest data.");
        }
      });
    return () => {
      active = false;
    };
  }, [reloadKey]);

  const contests = data?.contests || [];
  const totalPrize = data?.total_prize || 0;
  const trackCount = data?.track_count || contests.length;
  const highlights = data?.highlights || [];
  const announcements = data?.announcements || [];
  const guestSections = data?.guest_sections || [];
  const sponsorSections = data?.sponsor_sections || [];
  const clubPartners = data?.club_partners || [];

  useRevealObserver([contests.length, guestSections.length, sponsorSections.length]);

  useEffect(() => {
    const stmtBand = stmtBandRef.current;
    const stmtLeft = stmtLeftRef.current;
    const stmtRight = stmtRightRef.current;
    const prefersReduced =
      window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!stmtBand || !stmtLeft || !stmtRight || prefersReduced) return;

    let ticking = false;
    const updateStmt = () => {
      const rect = stmtBand.getBoundingClientRect();
      const vh = window.innerHeight || 800;
      const progress = Math.max(-1, Math.min(1, (rect.top + rect.height / 2 - vh / 2) / vh));
      const shift = progress * 48;
      stmtLeft.style.transform = `translate3d(${(-shift).toFixed(1)}px, 0, 0)`;
      stmtRight.style.transform = `translate3d(${shift.toFixed(1)}px, 0, 0)`;
      ticking = false;
    };
    const onScroll = () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(updateStmt);
      }
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    updateStmt();
    return () => window.removeEventListener("scroll", onScroll);
  }, [trackCount]);

  useEffect(() => {
    const root = capacitySectionRef.current;
    const prefersReduced =
      window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!root || prefersReduced || !("IntersectionObserver" in window)) return;

    const grids = Array.from(root.querySelectorAll("[data-seat-grid]"));
    const observers = grids.map((grid) => {
      const squares = Array.from(grid.querySelectorAll(".seat-sq"));
      squares.forEach((sq) => {
        sq.style.opacity = "0.15";
      });
      const obs = new IntersectionObserver(
        (entries) => {
          if (entries.some((e) => e.isIntersecting)) {
            squares.forEach((sq, i) => {
              setTimeout(() => {
                sq.style.opacity = "1";
              }, i * 18);
            });
            obs.disconnect();
          }
        },
        { threshold: 0.2 }
      );
      obs.observe(grid);
      return obs;
    });
    return () => observers.forEach((o) => o.disconnect());
  }, [contests.length]);

  const slottedContests = contests.filter((c) => Number(c.max_slots || 0) > 0);
  const day1Slots = highlights.filter((s) => s.day === "day_1");
  const day2Slots = highlights.filter((s) => s.day === "day_2");

  if (!data) {
    return (
      <section className="section-pad bg-poster">
        <div className="container">
          {loadError ? (
            <div className="poster-card poster-card--heavy" style={{ maxWidth: 540 }}>
              <span className="t-label t-red">Connection Issue</span>
              <p className="t-body t-muted">{loadError}</p>
              <button
                type="button"
                onClick={() => setReloadKey((k) => k + 1)}
                className="btn btn-primary"
                style={{ alignSelf: "flex-start" }}
              >
                Retry &rarr;
              </button>
            </div>
          ) : (
            <p className="t-label">Loading Dr. M I Patwari National Fest 2027...</p>
          )}
        </div>
      </section>
    );
  }

  return (
    <>
      <HeroDoorsOpen contests={contests} trackCount={trackCount} />
      <HeroTicketRing contests={contests} />

      <section id="statementBand" ref={stmtBandRef} className="statement-band bg-poster rule-bottom">
        <div className="container">
          <h2 className="t-section" style={{ lineHeight: 0.9 }}>
            <span id="stmtLeft" ref={stmtLeftRef} className="statement-line">
              {trackCount} SEGMENTS.
            </span>
            <span id="stmtRight" ref={stmtRightRef} className="statement-line t-red">
              ONE NATIONAL STAGE.
            </span>
          </h2>
          <p className="t-lead t-muted" style={{ marginTop: 24, maxWidth: 560 }}>
            Dr. M I Patwari National Fest - 2027 brings engineering, AI, robotics, and programming teams to Dhaka
            International University.
          </p>
        </div>
      </section>

      <section className="section-pad bg-band rule-bottom" aria-labelledby="heading-segments">
        <div className="container">
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              alignItems: "flex-end",
              justifyContent: "space-between",
              gap: 20,
              marginBottom: 32,
            }}
          >
            <div>
              <h2 id="heading-segments" className="t-section">
                Competition Lineup
              </h2>
            </div>
            <Link to="/contests/" className="btn btn-hoarding btn-mobile-full">
              Filter All Segments &rarr;
            </Link>
          </div>

          <div className="rule-heavy-top">
            {contests.map((c) => (
              <article key={c.id} className="event-row event-row--home reveal-item">
                <div className="t-row t-red" style={{ fontSize: 20 }}>
                  {c.team_label}
                </div>

                <div>
                  <h3 className="t-row">
                    <Link to={`/contests/${c.slug}/`}>{c.title}</Link>
                  </h3>
                  <p className="t-body t-muted" style={{ marginTop: 4, fontSize: 14 }}>
                    {c.tagline}
                  </p>
                </div>

                <div>
                  <div className="prize-pill">
                    <span className="prize-pill-label">Prize Pool</span>
                    <strong className="prize-pill-amount">৳{Number(c.prize_pool || 0).toLocaleString()}</strong>
                  </div>
                </div>

                <div className="event-row-action">
                  <Link to={`/contests/${c.slug}/`} className="btn btn-outline" style={{ minHeight: 44, padding: "0 16px" }}>
                    Details &rarr;
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section-pad bg-hoarding on-dark" aria-labelledby="heading-schedule">
        <div className="container">
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              alignItems: "flex-end",
              justifyContent: "space-between",
              gap: 20,
              marginBottom: 36,
            }}
          >
            <div>
              <span className="t-label t-yellow">Jan 23–24, 2027</span>
              <h2 id="heading-schedule" className="t-section" style={{ marginTop: 6 }}>
                Schedule &amp; Notices
              </h2>
            </div>
            <Link to="/schedule/" className="btn btn-outline-light btn-mobile-full">
              Full Timetable &rarr;
            </Link>
          </div>

          <div className="week-cols">
            <div
              className={`week-col${activeWeekCol === 0 ? " is-active" : ""}`}
              tabIndex={0}
              role="button"
              aria-expanded={activeWeekCol === 0}
              onClick={() => setActiveWeekCol(0)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  setActiveWeekCol(0);
                }
              }}
            >
              <div>
                <span className="t-label" style={{ color: "var(--rose)" }}>
                  Friday · Opening
                </span>
                <div className="t-section" style={{ fontSize: 44, marginTop: 6 }}>
                  23 JAN
                </div>
                <div className="t-label" style={{ marginTop: 6, color: "var(--concrete)" }}>
                  {day1Slots.length} highlights
                </div>
              </div>
              <div className="week-chips">
                {day1Slots.length > 0 ? (
                  day1Slots.map((s) => (
                    <div key={s.id} className="week-chip">
                      <strong className="t-label t-red">{s.start_time}</strong>
                      <span style={{ fontWeight: 600 }}>{s.title}</span>
                      {s.location && (
                        <span className="t-label" style={{ color: "var(--concrete)", marginLeft: "auto" }}>
                          {s.location}
                        </span>
                      )}
                    </div>
                  ))
                ) : (
                  <div className="week-chip">
                    <span>Check the full timetable for Day 1 sessions.</span>
                  </div>
                )}
              </div>
            </div>

            <div
              className={`week-col${activeWeekCol === 1 ? " is-active" : ""}`}
              tabIndex={0}
              role="button"
              aria-expanded={activeWeekCol === 1}
              onClick={() => setActiveWeekCol(1)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  setActiveWeekCol(1);
                }
              }}
            >
              <div>
                <span className="t-label" style={{ color: "var(--rose)" }}>
                  Saturday · Finals
                </span>
                <div className="t-section" style={{ fontSize: 44, marginTop: 6 }}>
                  24 JAN
                </div>
                <div className="t-label" style={{ marginTop: 6, color: "var(--concrete)" }}>
                  {day2Slots.length} highlights
                </div>
              </div>
              <div className="week-chips">
                {day2Slots.length > 0 ? (
                  day2Slots.map((s) => (
                    <div key={s.id} className="week-chip">
                      <strong className="t-label t-red">{s.start_time}</strong>
                      <span style={{ fontWeight: 600 }}>{s.title}</span>
                      {s.location && (
                        <span className="t-label" style={{ color: "var(--concrete)", marginLeft: "auto" }}>
                          {s.location}
                        </span>
                      )}
                    </div>
                  ))
                ) : (
                  <div className="week-chip">
                    <span>Finals &amp; prize giving ceremony across all tracks.</span>
                  </div>
                )}
              </div>
            </div>

            <div
              className={`week-col${activeWeekCol === 2 ? " is-active" : ""}`}
              tabIndex={0}
              role="button"
              aria-expanded={activeWeekCol === 2}
              onClick={() => setActiveWeekCol(2)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  setActiveWeekCol(2);
                }
              }}
            >
              <div>
                <span className="t-label" style={{ color: "var(--pass)" }}>
                  Bulletins
                </span>
                <div className="t-section" style={{ fontSize: 44, marginTop: 6 }}>
                  UPDATES
                </div>
                <div className="t-label" style={{ marginTop: 6, color: "var(--concrete)" }}>
                  {announcements.length} notice(s)
                </div>
              </div>
              <div className="week-chips">
                {announcements.length > 0 ? (
                  announcements.map((a) => (
                    <div key={a.id} className="week-chip">
                      <span className="flag flag-red">{a.priority}</span>
                      <strong style={{ color: "var(--paint)" }}>{a.title}</strong>
                      <span style={{ fontSize: 13, color: "var(--concrete)", width: "100%" }}>{a.body}</span>
                    </div>
                  ))
                ) : (
                  <div className="week-chip">
                    <span>No active circulars right now.</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {slottedContests.length > 0 && (
        <section className="section-pad bg-poster rule-bottom" ref={capacitySectionRef} aria-labelledby="heading-capacity">
          <div className="container">
            <div style={{ marginBottom: 32 }}>
              <span className="t-label t-red">Live Team Capacity</span>
              <h2 id="heading-capacity" className="t-section" style={{ marginTop: 6 }}>
                Going Fast
              </h2>
            </div>

            <div className="grid-3">
              {slottedContests.slice(0, 3).map((c) => {
                const left = Math.max(Number(c.max_slots || 0) - Number(c.total_registrations || 0), 0);
                const openBoxes = c.max_slots > 0 ? Math.round((left / c.max_slots) * 30) : 0;
                return (
                  <article key={c.id} className="seat-map-card reveal-item">
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
                      <strong className="t-row" style={{ fontSize: 22, color: "var(--paint)" }}>
                        {c.title}
                      </strong>
                      <span className="flag flag-red">{c.team_label}</span>
                    </div>

                    <div className="seat-grid" data-seat-grid aria-hidden="true">
                      {Array.from({ length: 30 }).map((_, i) => (
                        <span key={i} className={`seat-sq${i >= 30 - openBoxes ? " is-open" : ""}`} />
                      ))}
                    </div>

                    <div>
                      <div className="t-giant-num t-yellow" style={{ fontSize: 84 }}>
                        {left}
                      </div>
                      <p className="t-body" style={{ color: "var(--paint)", marginTop: 6 }}>
                        <strong>
                          {left} left of {c.max_slots} team slots
                        </strong>
                      </p>
                      <p className="t-label" style={{ color: "var(--concrete)", marginTop: 2 }}>
                        {c.venue}
                      </p>
                    </div>

                    <Link to={`/register/?contest=${c.slug}`} className="btn btn-primary" style={{ width: "100%" }}>
                      Reserve Slot &rarr;
                    </Link>
                  </article>
                );
              })}
            </div>
          </div>
        </section>
      )}

      <section className="section-pad bg-band rule-bottom">
        <div className="container">
          <h2 className="t-section t-red" style={{ maxWidth: 960 }}>
            THE FEE YOU SEE IS THE FEE YOU PAY. NO SURPRISES AT CHECKOUT.
          </h2>
          <p className="t-lead t-muted" style={{ marginTop: 20, maxWidth: 600 }}>
            Preliminary idea and Kaggle stages are free to enter. Paid tracks verify mobile-banking transactions directly
            through your tracking code.
          </p>
        </div>
      </section>

      <section className="section-pad bg-hoarding on-dark" aria-label="Fest figures">
        <div className="container">
          <div className="grid-2" style={{ gap: 40 }}>
            <div className="reveal-item">
              <div className="t-proof-num t-yellow">
                <span className="currency-mark">৳</span>
                {Number(totalPrize).toLocaleString()}
              </div>
              <div className="t-label" style={{ color: "var(--paint)", marginTop: 14 }}>
                Total Prize Pool
              </div>
              <p className="t-body" style={{ color: "var(--concrete)", marginTop: 8 }}>
                Distributed across champions and runners-up in all {trackCount} segments.
              </p>
            </div>
            <div className="reveal-item">
              <div className="t-proof-num t-yellow">{trackCount}</div>
              <div className="t-label" style={{ color: "var(--paint)", marginTop: 14 }}>
                National Segments
              </div>
              <p className="t-body" style={{ color: "var(--concrete)", marginTop: 8 }}>
                Robotics, hackathon, datathon, CTF, circuit solving, math olympiad, and quiz.
              </p>
            </div>
          </div>
        </div>
      </section>

      {guestSections.length > 0 && (
        <section className="section-pad bg-poster rule-bottom" aria-labelledby="heading-guests">
          <div className="container">
            <h2 id="heading-guests" className="t-section" style={{ marginBottom: 40 }}>
              Guests &amp; Jury
            </h2>

            <div style={{ display: "flex", flexDirection: "column", gap: 48 }}>
              {guestSections.map((gs) => (
                <div key={gs.id}>
                  <h3 className="t-band rule-heavy-bottom" style={{ paddingBottom: 10, marginBottom: 24 }}>
                    {gs.title}
                  </h3>
                  <div className="grid-3">
                    {(gs.guests || []).map((g) => (
                      <article key={g.id} className="poster-card reveal-item">
                        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
                          {g.photo && (
                            <div
                              className="zoom-wrap"
                              style={{ width: 76, height: 76, flexShrink: 0, border: "1px solid var(--hoarding)" }}
                            >
                              <img
                                src={g.photo}
                                alt={g.name}
                                className="bw-photo"
                                style={{ width: "100%", height: "100%", objectFit: "cover" }}
                                loading="lazy"
                                decoding="async"
                              />
                            </div>
                          )}
                          <div>
                            <h4 className="t-row" style={{ fontSize: 20 }}>
                              {g.name}
                            </h4>
                            <p className="t-body t-muted" style={{ fontSize: 13, lineHeight: "18px", marginTop: 4 }}>
                              {g.role}
                            </p>
                          </div>
                        </div>
                        {g.bio && (
                          <details>
                            <summary className="t-label" style={{ cursor: "pointer", color: "var(--seat)", paddingBlock: 4 }}>
                              Read Biography
                            </summary>
                            <p className="t-body t-muted" style={{ fontSize: 14, marginTop: 10, whiteSpace: "pre-line" }}>
                              {g.bio}
                            </p>
                          </details>
                        )}
                        {g.links && g.links.length > 0 && (
                          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: "auto" }}>
                            {g.links.map((lk, idx) => (
                              <a key={idx} href={lk.url} target="_blank" rel="noopener" className="flag flag-band">
                                {lk.label} &rarr;
                              </a>
                            ))}
                          </div>
                        )}
                      </article>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      <section className="section-pad bg-band rule-bottom">
        <div className="container">
          <h2 className="t-band" style={{ marginBottom: 32 }}>
            PICK &rarr; REGISTER &rarr; TRACK &rarr; COMPETE
          </h2>
          <div className="grid-4" style={{ marginBottom: 32 }}>
            <div className="poster-card">
              <span className="t-label t-red">01</span>
              <strong className="t-row" style={{ fontSize: 22 }}>
                Pick Segment
              </strong>
              <p className="t-body t-muted" style={{ fontSize: 14 }}>
                Review team sizes, rules, and slot availability.
              </p>
            </div>
            <div className="poster-card">
              <span className="t-label t-red">02</span>
              <strong className="t-row" style={{ fontSize: 22 }}>
                Register Team
              </strong>
              <p className="t-body t-muted" style={{ fontSize: 14 }}>
                Get your instant <span style={{ fontWeight: 700 }}>dmipn-</span> tracking code.
              </p>
            </div>
            <div className="poster-card">
              <span className="t-label t-red">03</span>
              <strong className="t-row" style={{ fontSize: 22 }}>
                Portal &amp; Exam
              </strong>
              <p className="t-body t-muted" style={{ fontSize: 14 }}>
                Check payment approval and take online MCQ tests.
              </p>
            </div>
            <div className="poster-card">
              <span className="t-label t-red">04</span>
              <strong className="t-row" style={{ fontSize: 22 }}>
                Compete Onsite
              </strong>
              <p className="t-body t-muted" style={{ fontSize: 14 }}>
                Report at DIU on 23–24 January 2027.
              </p>
            </div>
          </div>
          <Link to="/register/" className="btn btn-primary btn-mobile-full">
            Register Your Team &rarr;
          </Link>
        </div>
      </section>

      <PartnersMarquee sponsorSections={sponsorSections} clubPartners={clubPartners} />
      <VenueLocation />
    </>
  );
}
