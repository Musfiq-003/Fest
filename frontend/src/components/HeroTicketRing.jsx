import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const DEFAULT_HERO_PHOTOS = [
  "/static/images/485731742_1660616124750383_3334489448459281581_n.jpg",
  "/static/images/485768630_1660790171399645_8965053968017450576_n.jpg",
  "/static/images/485052002_1660790504732945_994424546992852819_n.jpg",
  "/static/images/485121299_1660790178066311_8849096042171214127_n.jpg",
  "/static/images/485180904_1660791348066194_2043919447858953920_n.jpg",
  "/static/images/470164626_1339371337426422_2664181701264299462_n.jpg",
  "/static/images/470206446_1339368440760045_5318742185879826176_n.jpg",
  "/static/images/485358518_1660791344732861_2115531397876998441_n.jpg",
];

function QrSvg({ seed }) {
  const cells = useMemo(() => {
    let s = seed * 9301 + 49297;
    const rnd = () => {
      s = (s * 9301 + 49297) % 233280;
      return s / 233280;
    };
    const rects = [];
    for (let y = 0; y < 11; y += 1) {
      for (let x = 0; x < 11; x += 1) {
        const corner = (x < 4 && y < 4) || (x > 6 && y < 4) || (x < 4 && y > 6);
        if (!corner && rnd() > 0.5) {
          rects.push({ x, y });
        }
      }
    }
    return rects;
  }, [seed]);

  return (
    <svg viewBox="0 0 11 11" aria-hidden="true">
      <rect x="0" y="0" width="3" height="3" fill="none" stroke="#0F0F0F" strokeWidth="1" />
      <rect x="1" y="1" width="1" height="1" fill="#0F0F0F" />
      <rect x="7" y="0" width="3" height="3" fill="none" stroke="#0F0F0F" strokeWidth="1" />
      <rect x="8" y="1" width="1" height="1" fill="#0F0F0F" />
      <rect x="0" y="7" width="3" height="3" fill="none" stroke="#0F0F0F" strokeWidth="1" />
      <rect x="1" y="8" width="1" height="1" fill="#0F0F0F" />
      {cells.map((c, idx) => (
        <rect key={idx} x={c.x} y={c.y} width="1" height="1" fill="#0F0F0F" />
      ))}
    </svg>
  );
}

export default function HeroTicketRing({ contests = [] }) {
  const { site_config } = useAuth();
  const cfg = site_config || {};
  const heroPhotos =
    Array.isArray(cfg.hero_ring_photos) && cfg.hero_ring_photos.length > 0
      ? cfg.hero_ring_photos
      : DEFAULT_HERO_PHOTOS;
  const eventDates = cfg.event_dates_label || "23–24 Jan 2027";
  const venueLabel = cfg.venue_name || "DIU Campus";

  const stageRef = useRef(null);
  const surfaceRef = useRef(null);
  const tiltRef = useRef(null);
  const ringRef = useRef(null);

  const ringItems = useMemo(() => {
    if (!contests.length) {
      return [
        {
          cardIdx: 0,
          cardKind: 0,
          loopNum: "01",
          prizeShort: eventDates,
          title: "National Segments",
          meta: eventDates,
          slotLabel: venueLabel,
          href: "/contests/",
          prizePool: 0,
          freeCells: 14,
          photo: heroPhotos[0],
        },
      ];
    }
    const items = [];
    for (let pass = 0; pass < 3; pass += 1) {
      contests.forEach((c, cIdx) => {
        const cardIdx = pass * contests.length + cIdx;
        const maxSlots = Number(c.max_slots || 0);
        const freeCells = !maxSlots ? 14 : Math.min(48, Math.max(6, Math.round(maxSlots / 2)));
        items.push({
          cardIdx,
          cardKind: cardIdx % 4,
          loopNum: String(cIdx + 1).padStart(2, "0"),
          prizeShort: `৳${Math.floor((c.prize_pool || 0) / 1000)}K`,
          title: c.title,
          meta: c.team_label,
          slotLabel: maxSlots ? `Onsite slot ${maxSlots}` : "Open",
          href: `/contests/${c.slug}/`,
          prizePool: Number(c.prize_pool || 0),
          freeCells,
          photo: heroPhotos[cardIdx % heroPhotos.length],
        });
      });
    }
    return items;
  }, [contests, heroPhotos, eventDates, venueLabel]);

  const [detail, setDetail] = useState(() => ({
    prizeShort: ringItems[0]?.prizeShort || "23–24",
    title: ringItems[0]?.title || "National Segments",
    meta: ringItems[0]?.meta || "23–24 Jan 2027 · DIU",
    slotLabel: ringItems[0]?.slotLabel || "",
    href: ringItems[0]?.href || "/contests/",
  }));
  const [swapping, setSwapping] = useState(false);

  useEffect(() => {
    const first = ringItems[0];
    if (first) {
      setDetail({
        prizeShort: first.prizeShort,
        title: first.title,
        meta: first.meta,
        slotLabel: first.slotLabel,
        href: first.href,
      });
    }
  }, [ringItems]);

  useEffect(() => {
    const stage = stageRef.current;
    const dragSurface = surfaceRef.current;
    const tilt = tiltRef.current;
    const ring = ringRef.current;
    if (!stage || !dragSurface || !tilt || !ring) return;

    const slots = Array.from(ring.querySelectorAll(".ring-card-slot"));
    const N = slots.length;
    if (!N) return;

    const prefersReduced =
      window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const STEP = 360 / N;
    const PERSPECTIVE = 2200;
    let R = 1094;
    let rot = 0;
    let target = 0;
    let drag = false;
    let hover = false;
    let lastX = 0;
    let moved = 0;
    let idx = 0;
    let activeSlot = slots[0];
    let swapTimer = null;
    let rafId = 0;
    let last = performance.now();

    const updateDetail = (slot, immediate) => {
      if (!slot) return;
      const next = {
        prizeShort: slot.dataset.prizeShort || "",
        title: slot.dataset.title || "",
        meta: slot.dataset.meta || "",
        slotLabel: slot.dataset.slot || "",
        href: slot.dataset.href || "/contests/",
      };
      if (immediate || prefersReduced) {
        setDetail(next);
        return;
      }
      if (swapTimer) clearTimeout(swapTimer);
      setSwapping(true);
      swapTimer = setTimeout(() => {
        setDetail(next);
        setSwapping(false);
      }, 140);
    };

    const syncSelection = (hoveredSlot) => {
      const nextActive = hoveredSlot || slots[idx];
      if (nextActive && nextActive !== activeSlot) {
        activeSlot = nextActive;
        updateDetail(activeSlot, false);
      }
    };

    const layout = () => {
      const cw = slots[0].getBoundingClientRect().width || 160;
      R =
        N <= 2
          ? 240
          : Math.max((cw / 2) / Math.tan(Math.PI / N) * 1.15, Math.min(window.innerWidth * 0.62, 1120));
      stage.style.setProperty("--ring-r", `${R.toFixed(1)}px`);
      stage.style.setProperty("--title-scale", ((PERSPECTIVE + R) / PERSPECTIVE).toFixed(4));
      slots.forEach((slot, i) => {
        slot.style.transform = `rotateY(${i * STEP}deg) translateZ(${R}px)`;
      });
    };

    const goTo = (i) => {
      const d = (((-i * STEP - target) % 360) + 540) % 360 - 180;
      target += d;
    };

    const syncBackCards = () => {
      for (let j = 0; j < N; j += 1) {
        const relDeg = ((((j * STEP + rot) % 360) + 540) % 360) - 180;
        const absDeg = Math.abs(relDeg);
        const isOuter = absDeg > 54;
        const isBack = absDeg > 84;
        if (slots[j].classList.contains("is-outer") !== isOuter) {
          slots[j].classList.toggle("is-outer", isOuter);
        }
        if (slots[j].classList.contains("is-back") !== isBack) {
          slots[j].classList.toggle("is-back", isBack);
        }
        if ((isOuter || isBack) && slots[j].classList.contains("is-hovered")) {
          slots[j].classList.remove("is-hovered");
        }
      }
    };

    const linkClickHandlers = [];
    slots.forEach((slot) => {
      const link = slot.querySelector("a");
      if (link) {
        const handler = (e) => {
          if (moved > 6 || slot.classList.contains("is-outer") || slot.classList.contains("is-back")) {
            e.preventDefault();
          }
        };
        link.addEventListener("click", handler);
        linkClickHandlers.push([link, handler]);
      }
    });

    const frame = (now) => {
      const dt = Math.min(64, now - last);
      last = now;
      if (!drag && !hover && !prefersReduced) {
        target -= dt * 0.0018;
      }
      const diff = target - rot;
      if (drag || !hover || Math.abs(diff) > 0.0004) {
        rot += diff * (prefersReduced ? 1 : 0.085);
        ring.style.transform = `translateZ(${-R}px) rotateY(${rot}deg)`;
        syncBackCards();
        const a = (((-rot % 360) + 360) % 360);
        const k = Math.round(a / STEP) % N;
        if (k !== idx) {
          idx = k;
          slots.forEach((c, j) => c.classList.toggle("is-front", j === k));
          if (!ring.classList.contains("has-hover")) {
            syncSelection(null);
          }
        }
      }
      rafId = requestAnimationFrame(frame);
    };

    const onPointerDown = (e) => {
      if (e.target && e.target.closest && e.target.closest("#heroDetailBar, .hero-live-bar")) return;
      drag = true;
      moved = 0;
      lastX = e.clientX;
      dragSurface.classList.add("is-dragging");
    };

    const onPointerMove = (e) => {
      if (drag) {
        const dx = e.clientX - lastX;
        lastX = e.clientX;
        moved += Math.abs(dx);
        target += dx * 0.28;
      }
      if (e.pointerType !== "mouse") {
        if (hover) {
          hover = false;
          ring.classList.remove("has-hover");
          slots.forEach((s) => s.classList.remove("is-hovered"));
          syncSelection(null);
        }
        return;
      }
      const overCard = e.target && e.target.closest ? e.target.closest("#heroRingStage .ring-card") : null;
      const rawSlot = overCard ? overCard.closest(".ring-card-slot") : null;
      const hoveredSlot =
        rawSlot && !rawSlot.classList.contains("is-outer") && !rawSlot.classList.contains("is-back")
          ? rawSlot
          : null;
      hover = Boolean(hoveredSlot);
      ring.classList.toggle("has-hover", Boolean(hoveredSlot));
      slots.forEach((s, i) => {
        const isHov = s === hoveredSlot;
        if (isHov && !s.classList.contains("is-hovered")) {
          const worldY = ((((i * STEP + rot) % 360) + 540) % 360) - 180;
          const rad = (worldY * Math.PI) / 180;
          const tiltRad = (6.5 * Math.PI) / 180;
          const dzRing = -R * (1 - Math.cos(rad));
          const yOffset = (0.69 - 0.38) * (stage.clientHeight || 520);
          const wx = R * Math.sin(rad);
          const wy = yOffset + dzRing * Math.sin(tiltRad);
          const wz = dzRing * Math.cos(tiltRad);
          const dz = 105 - wz;
          const dx = (-wx * dz) / (PERSPECTIVE - wz);
          const dy = (-wy * dz) / (PERSPECTIVE - wz);
          s.style.setProperty("--hover-fix-y", `${(-worldY).toFixed(2)}deg`);
          s.style.setProperty("--hover-fix-x", `${dx.toFixed(1)}px`);
          s.style.setProperty("--hover-fix-pxy", `${dy.toFixed(1)}px`);
          s.style.setProperty("--hover-fix-z", `${dz.toFixed(1)}px`);
        }
        s.classList.toggle("is-hovered", isHov);
      });
      syncSelection(hoveredSlot);

      const r = stage.getBoundingClientRect();
      if (!prefersReduced && e.clientY >= r.top && e.clientY <= r.bottom && e.pointerType === "mouse") {
        const nx = e.clientX / window.innerWidth - 0.5;
        const ny = (e.clientY - r.top) / (r.height || 1) - 0.5;
        const tiltY = nx * 8;
        const tiltX = -6.5 - ny * 5;
        const shiftY = 2 + ny * 2.2;
        tilt.style.transform = `translateY(${shiftY.toFixed(2)}%) rotateX(${tiltX.toFixed(
          2
        )}deg) rotateY(${tiltY.toFixed(2)}deg)`;
      } else if (!prefersReduced) {
        tilt.style.transform = "translateY(2%) rotateX(-6.5deg)";
      }
    };

    const onPointerUp = () => {
      if (!drag) return;
      drag = false;
      dragSurface.classList.remove("is-dragging");
      target = Math.round(target / STEP) * STEP;
      setTimeout(() => {
        moved = 0;
      }, 0);
    };

    const onPointerLeave = () => {
      hover = false;
      ring.classList.remove("has-hover");
      slots.forEach((s) => s.classList.remove("is-hovered"));
      syncSelection(null);
      tilt.style.transform = "translateY(2%) rotateX(-6.5deg)";
    };

    const onKeyDown = (e) => {
      const tag = document.activeElement && document.activeElement.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (e.key === "ArrowRight") goTo((idx + 1) % N);
      if (e.key === "ArrowLeft") goTo((idx - 1 + N) % N);
    };

    dragSurface.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    dragSurface.addEventListener("pointerleave", onPointerLeave);
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("resize", layout);

    layout();
    syncBackCards();
    ring.style.transform = `translateZ(${-R}px) rotateY(${rot}deg)`;
    rafId = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(rafId);
      if (swapTimer) clearTimeout(swapTimer);
      dragSurface.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      dragSurface.removeEventListener("pointerleave", onPointerLeave);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("resize", layout);
      linkClickHandlers.forEach(([link, handler]) => link.removeEventListener("click", handler));
    };
  }, [ringItems]);

  const totalRing = ringItems.length;

  return (
    <section className="hero-stage bg-seat on-dark" ref={surfaceRef} aria-label="Featured Fest Stage">
      <div className="hero-arena" id="heroRingStage" ref={stageRef} aria-label="All competition segments">
        <div className="hero-3d-world">
          <div className="hero-title-layer">
            <div className="hero-title-block">
              <h2 className="t-stage">
                <span style={{ display: "block", color: "var(--paint)" }}>READY TO BUILD?</span>
                <span style={{ display: "block", color: "var(--pass)" }}>TAKE YOUR PICK.</span>
              </h2>
            </div>
          </div>

          <div className="ring-tilt" id="heroRingTilt" ref={tiltRef}>
            <div className="ring-carousel" id="heroRing" ref={ringRef} data-ring-segments={contests.length}>
              {ringItems.map((item) => (
                <div
                  key={item.cardIdx}
                  className={`ring-card-slot${item.cardIdx === 0 ? " is-front" : ""}`}
                  style={{ "--ring-deg": `${((item.cardIdx * 360) / totalRing).toFixed(3)}deg` }}
                  data-prize-short={item.prizeShort}
                  data-title={item.title}
                  data-meta={item.meta}
                  data-slot={item.slotLabel}
                  data-href={item.href}
                >
                  {item.cardKind === 0 && (
                    <Link to={item.href} className="ring-card ring-card--ticket" draggable={false}>
                      <div className="rc-in">
                        <strong className="rc-title">{item.title}</strong>
                        <div className="rc-num-row">
                          <span className="rc-num">{item.loopNum}</span>
                          <div className="rc-meta">
                            <span>{item.meta}</span>
                            <span>{contests.length ? "23–24 Jan 2027 · DIU" : "DIU Campus"}</span>
                          </div>
                        </div>
                        <div className="rc-qr" aria-hidden="true">
                          <QrSvg seed={item.cardIdx + 3} />
                        </div>
                        <div className="rc-ft">
                          <span>{contests.length ? "Prize Pool" : "Explore"}</span>
                          <strong>{contests.length ? `৳${item.prizePool.toLocaleString()}` : "All Tracks"}</strong>
                        </div>
                      </div>
                    </Link>
                  )}

                  {item.cardKind === 1 && (
                    <Link to={item.href} className="ring-card ring-card--poster" draggable={false}>
                      <img src={item.photo} alt={item.title} className="rc-poster-img" loading="lazy" decoding="async" draggable={false} />
                      <span className="rc-badge">৳{item.prizePool.toLocaleString()}</span>
                      <div className="rc-in rc-in--poster">
                        <strong className="rc-poster-cap">{item.title}</strong>
                      </div>
                    </Link>
                  )}

                  {item.cardKind === 2 && (
                    <Link to={item.href} className="ring-card ring-card--seats" draggable={false}>
                      <div className="rc-in">
                        <span className="rc-eyebrow">{item.meta}</span>
                        <strong className="rc-title">{item.title}</strong>
                        <div className="rc-grid" aria-hidden="true">
                          {Array.from({ length: 48 }).map((_, k) => (
                            <u key={k} className={k >= 48 - item.freeCells ? "is-free" : ""} />
                          ))}
                        </div>
                        <div className="rc-seats-foot">
                          <span className="rc-big">{item.prizeShort}</span>
                          <span className="rc-seats-sub">prize pool</span>
                        </div>
                      </div>
                    </Link>
                  )}

                  {item.cardKind === 3 && (
                    <Link to={item.href} className="ring-card ring-card--stat" draggable={false}>
                      <div className="rc-in">
                        <span className="rc-stat-num">{item.prizeShort}</span>
                        <strong className="rc-title">{item.title}</strong>
                        <span className="rc-stat-sub">{item.meta} · DIU</span>
                        <div className="rc-stat-foot">
                          <span className="rc-stat-tag">{item.loopNum}</span>
                          <span className="rc-seats-sub">prize pool</span>
                        </div>
                      </div>
                    </Link>
                  )}

                  <span className="ring-card-back" aria-hidden="true" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className={`hero-detail-bar${swapping ? " is-swapping" : ""}`} id="heroDetailBar" aria-live="polite">
        <div className="hero-detail-num hero-detail-swap" id="heroDetailNum">
          {detail.prizeShort}
        </div>
        <div className="hero-detail-txt hero-detail-swap">
          <h2 id="heroDetailTitle">{detail.title}</h2>
          <p id="heroDetailMeta">
            {detail.meta}
            {detail.slotLabel ? (
              <>
                {" "}
                · <em>{detail.slotLabel}</em>
              </>
            ) : null}
          </p>
        </div>
        <Link className="hero-detail-btn" id="heroDetailBtn" to={detail.href}>
          View Details <span>&rarr;</span>
        </Link>
      </div>

      <div className="hero-live-bar">
        <div className="container hero-live-inner">
          <span className="hero-date-tag">23–24 JAN, 2027</span>
          <span className="hero-venue-tag">Dhaka International University</span>
        </div>
      </div>
    </section>
  );
}
