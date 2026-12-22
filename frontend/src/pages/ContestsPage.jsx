import React, { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { apiGetCached, getCachedSnapshot } from "../api";
import { useAuth } from "../context/AuthContext";

export default function ContestsPage() {
  const { site_config } = useAuth();
  const cfg = site_config || {};
  const [searchParams, setSearchParams] = useSearchParams();
  const category = searchParams.get("category") || "";
  const url = `/api/contests/${category ? `?category=${encodeURIComponent(category)}` : ""}`;
  const [data, setData] = useState(() => {
    const snap = getCachedSnapshot(url);
    return snap
      ? { contests: snap.contests || [], categories: snap.categories || [], loading: false }
      : { contests: [], categories: [], loading: true };
  });

  useEffect(() => {
    let active = true;
    const snap = getCachedSnapshot(url);
    if (snap) {
      setData({ contests: snap.contests || [], categories: snap.categories || [], loading: false });
    }
    apiGetCached(url)
      .then((res) => {
        if (active) setData({ contests: res.contests || [], categories: res.categories || [], loading: false });
      })
      .catch(() => {
        if (active) setData((p) => ({ ...p, loading: false }));
      });
    return () => {
      active = false;
    };
  }, [url]);

  return (
    <>
      <section className="bg-band section-pad--tight rule-heavy-bottom">
        <div className="container">
          <h1 className="t-section">{cfg.contests_page_title || "Competition Segments"}</h1>
          <p className="t-lead t-muted" style={{ marginTop: 12, maxWidth: 620 }}>
            {cfg.contests_page_subtitle ||
              "Filter all active tracks at Dr. M I Patwari National Fest - 2027. Check slot limits, rules, and team requirements."}
          </p>

          <div className="filter-bar" style={{ marginTop: 24 }} role="navigation" aria-label="Filter segments">
            <button
              type="button"
              className={`filter-chip${!category ? " is-active" : ""}`}
              onClick={() => setSearchParams({})}
            >
              All Segments
            </button>
            {data.categories.map(([catSlug, catTitle]) => (
              <button
                key={catSlug}
                type="button"
                className={`filter-chip${category === catSlug ? " is-active" : ""}`}
                onClick={() => setSearchParams({ category: catSlug })}
              >
                {catTitle}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="section-pad--tight bg-poster">
        <div className="container">
          {data.loading ? (
            <p className="t-label">Loading segments...</p>
          ) : data.contests.length > 0 ? (
            <div className="rule-heavy-top">
              {data.contests.map((c) => (
                <article key={c.id} className="event-row event-row--home">
                  <div className="t-row t-red" style={{ fontSize: 20 }}>
                    {c.team_label}
                  </div>

                  <div>
                    <h2 className="t-row">
                      <Link to={`/contests/${c.slug}/`}>{c.title}</Link>
                    </h2>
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

                  <div className="event-row-action" style={{ flexWrap: "wrap", gap: 8 }}>
                    <Link to={`/contests/${c.slug}/`} className="btn btn-outline" style={{ minHeight: 44, padding: "0 14px" }}>
                      Rules
                    </Link>
                    {Boolean(c.is_registration_open) && (
                      <Link
                        to={`/register/?contest=${c.slug}`}
                        className="btn btn-primary"
                        style={{ minHeight: 44, padding: "0 14px" }}
                      >
                        Enter &rarr;
                      </Link>
                    )}
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="poster-card poster-card--heavy" style={{ textAlign: "center", padding: "48px 24px" }}>
              <h2 className="t-band">No Segments Found</h2>
              <p className="t-body t-muted">Clear the active filter to browse all tracks.</p>
              <div style={{ marginTop: 12 }}>
                <button type="button" onClick={() => setSearchParams({})} className="btn btn-primary">
                  Show All Segments &rarr;
                </button>
              </div>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
