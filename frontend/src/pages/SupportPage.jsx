import React, { useEffect, useState } from "react";
import { apiGetCached, getCachedSnapshot } from "../api";
import { useAuth } from "../context/AuthContext";

export default function SupportPage() {
  const { site_config } = useAuth();
  const cfg = site_config || {};
  const [supports, setSupports] = useState(() => getCachedSnapshot("/api/support/")?.supports || []);
  const [loading, setLoading] = useState(() => !getCachedSnapshot("/api/support/"));

  useEffect(() => {
    apiGetCached("/api/support/")
      .then((res) => setSupports(res.supports || []))
      .finally(() => setLoading(false));
  }, []);

  return (
    <>
      <section className="bg-band section-pad--tight rule-heavy-bottom">
        <div className="container">
          <h1 className="t-section">{cfg.support_page_title || "Support Desk"}</h1>
          <p className="t-lead t-muted" style={{ marginTop: 10, maxWidth: 600 }}>
            {cfg.support_page_subtitle ||
              "Segment coordinators and organizing committee contacts for registration, technical rules, and logistics."}
          </p>
        </div>
      </section>

      <section className="section-pad--tight bg-poster">
        <div className="container">
          {loading ? (
            <p className="t-label">Loading support contacts...</p>
          ) : supports.length > 0 ? (
            <div className="grid-3">
              {supports.map((s) => (
                <article key={s.id} className="poster-card poster-card--heavy">
                  <div>
                    <h2 className="t-row" style={{ fontSize: 24 }}>
                      {s.name}
                    </h2>
                    <div style={{ display: "flex", flexDirection: "column", gap: 4, marginTop: 10, fontSize: 15 }}>
                      {s.phone && (
                        <a href={`tel:${s.phone}`} style={{ fontWeight: 700, color: "var(--seat)" }}>
                          {s.phone}
                        </a>
                      )}
                      {s.email && (
                        <a href={`mailto:${s.email}`} className="t-muted" style={{ wordBreak: "break-all" }}>
                          {s.email}
                        </a>
                      )}
                    </div>
                  </div>

                  {s.segments && s.segments.length > 0 && (
                    <div
                      style={{
                        display: "flex",
                        flexWrap: "wrap",
                        gap: 6,
                        marginTop: "auto",
                        paddingTop: 12,
                        borderTop: "1px solid var(--concrete)",
                      }}
                    >
                      {s.segments.map((seg, i) => (
                        <span key={i} className="flag flag-band">
                          {seg}
                        </span>
                      ))}
                    </div>
                  )}
                </article>
              ))}
            </div>
          ) : (
            <div className="poster-card">
              <p className="t-body t-muted">No support contacts listed yet.</p>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
