import React, { useEffect, useState } from "react";
import { apiGetCached, getCachedSnapshot } from "../api";
import { useAuth } from "../context/AuthContext";

export default function SchedulePage() {
  const { site_config } = useAuth();
  const cfg = site_config || {};
  const [data, setData] = useState(() => {
    const snap = getCachedSnapshot("/api/schedule/");
    return snap
      ? { slots: snap.slots || [], announcements: snap.announcements || [], loading: false }
      : { slots: [], announcements: [], loading: true };
  });
  const [dayFilter, setDayFilter] = useState("all");

  useEffect(() => {
    let active = true;
    apiGetCached("/api/schedule/")
      .then((res) => {
        if (active) {
          setData({ slots: res.slots || [], announcements: res.announcements || [], loading: false });
        }
      })
      .catch(() => {
        if (active) setData((p) => ({ ...p, loading: false }));
      });
    return () => {
      active = false;
    };
  }, []);

  const visibleSlots = data.slots.filter((s) => dayFilter === "all" || s.day === dayFilter);

  return (
    <>
      <section className="bg-band section-pad--tight rule-heavy-bottom">
        <div className="container">
          <h1 className="t-section">{cfg.schedule_page_title || "Schedule & Notices"}</h1>
          <p className="t-lead t-muted" style={{ marginTop: 10 }}>
            {cfg.schedule_page_subtitle ||
              "Full two-day event timetable and official organizing committee announcements."}
          </p>

          <div className="filter-bar" style={{ marginTop: 24 }} role="tablist" aria-label="Schedule day filter">
            <button
              type="button"
              className={`filter-chip${dayFilter === "all" ? " is-active" : ""}`}
              onClick={() => setDayFilter("all")}
            >
              All Days
            </button>
            <button
              type="button"
              className={`filter-chip${dayFilter === "day_1" ? " is-active" : ""}`}
              onClick={() => setDayFilter("day_1")}
            >
              {cfg.schedule_day1_tab || "Day 1 · 23 Jan"}
            </button>
            <button
              type="button"
              className={`filter-chip${dayFilter === "day_2" ? " is-active" : ""}`}
              onClick={() => setDayFilter("day_2")}
            >
              {cfg.schedule_day2_tab || "Day 2 · 24 Jan"}
            </button>
          </div>
        </div>
      </section>

      <section className="section-pad--tight bg-poster">
        <div className="container">
          <div className="grid-2" style={{ gap: 40, alignItems: "start" }}>
            <div>
              <h2 className="t-band rule-heavy-bottom" style={{ paddingBottom: 10, marginBottom: 16 }}>
                Timetable
              </h2>
              {visibleSlots.length > 0 ? (
                <div id="scheduleList">
                  {visibleSlots.map((slot) => (
                    <article key={slot.id} style={{ padding: "18px 0", borderBottom: "1px solid var(--concrete)" }}>
                      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 10, marginBottom: 6 }}>
                        <span className="flag flag-black">{slot.day === "day_1" ? "Day 1" : "Day 2"}</span>
                        <strong className="t-label t-red">
                          {slot.start_time}
                          {slot.end_time ? ` – ${slot.end_time}` : ""}
                        </strong>
                        {Boolean(slot.is_highlight) && <span className="flag flag-yellow">Highlight</span>}
                      </div>
                      <h3 className="t-row" style={{ fontSize: 22 }}>
                        {slot.title}
                      </h3>
                      <div className="field-hint" style={{ marginTop: 4, fontSize: 14 }}>
                        {slot.contest_title && <span>{slot.contest_title}</span>}
                        {slot.location && <span> · {slot.location}</span>}
                        {slot.speaker_or_lead && <span> · Lead: {slot.speaker_or_lead}</span>}
                      </div>
                    </article>
                  ))}
                </div>
              ) : (
                <div className="poster-card">
                  <p className="t-body t-muted">Schedule slots will be published shortly.</p>
                </div>
              )}
            </div>

            <div>
              <h2 className="t-band rule-heavy-bottom" style={{ paddingBottom: 10, marginBottom: 16 }}>
                Announcements
              </h2>
              {data.announcements.length > 0 ? (
                <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                  {data.announcements.map((ann) => (
                    <article key={ann.id} className="poster-card poster-card--heavy">
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
                        <span
                          className={`flag ${
                            ann.priority === "urgent"
                              ? "flag-red"
                              : ann.priority === "important"
                              ? "flag-yellow"
                              : "flag-black"
                          }`}
                        >
                          {ann.priority}
                        </span>
                        <span className="field-hint">{ann.created_display}</span>
                      </div>
                      <h3 className="t-row" style={{ fontSize: 22 }}>
                        {ann.title}
                      </h3>
                      <p className="t-body t-muted">{ann.body}</p>
                    </article>
                  ))}
                </div>
              ) : (
                <div className="poster-card">
                  <p className="t-body t-muted">No published announcements yet.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
