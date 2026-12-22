import React, { useEffect, useState } from "react";
import { apiGetCached, getCachedSnapshot } from "../api";
import { useAuth } from "../context/AuthContext";

export default function AntiquityPage() {
  const { site_config } = useAuth();
  const cfg = site_config || {};
  const [antiquities, setAntiquities] = useState(() => getCachedSnapshot("/api/antiquity/")?.antiquities || []);
  const [lightboxSrc, setLightboxSrc] = useState("");

  useEffect(() => {
    apiGetCached("/api/antiquity/")
      .then((res) => setAntiquities(res.antiquities || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === "Escape" && lightboxSrc) setLightboxSrc("");
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [lightboxSrc]);

  return (
    <>
      <section className="bg-band section-pad--tight rule-heavy-bottom">
        <div className="container">
          <h1 className="t-section">{cfg.antiquity_page_title || "Antiquity Archive"}</h1>
          <p className="t-lead t-muted" style={{ marginTop: 10, maxWidth: 620 }}>
            {cfg.antiquity_page_subtitle ||
              "Past Dhaka International University carnivals and engineering fests in high-contrast poster photography."}
          </p>
        </div>
      </section>

      <section className="section-pad--tight bg-poster">
        <div className="container" style={{ display: "flex", flexDirection: "column", gap: 56 }}>
          {antiquities.map((item) => (
            <article key={item.id}>
              <h2 className="t-band rule-heavy-bottom" style={{ paddingBottom: 10 }}>
                {item.title}
              </h2>
              {item.description && (
                <p className="t-body t-muted" style={{ marginTop: 14, maxWidth: 740, whiteSpace: "pre-line" }}>
                  {item.description}
                </p>
              )}

              {item.images && item.images.length > 0 && (
                <div className="grid-3" style={{ marginTop: 24 }}>
                  {item.images.map((imgUrl, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setLightboxSrc(imgUrl)}
                      className="zoom-wrap"
                      style={{
                        padding: 0,
                        border: "2px solid var(--hoarding)",
                        background: "var(--hoarding)",
                        cursor: "pointer",
                        aspectRatio: "16/10",
                      }}
                      aria-label={`Preview ${item.title} photo`}
                    >
                      <img
                        src={imgUrl}
                        alt={item.title}
                        className="bw-photo"
                        style={{ width: "100%", height: "100%", objectFit: "cover" }}
                        loading="lazy"
                      />
                    </button>
                  ))}
                </div>
              )}
            </article>
          ))}
        </div>
      </section>

      {lightboxSrc && (
        <div
          id="lightbox"
          className="on-dark"
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 250,
            background: "rgba(15,15,15,0.94)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 24,
          }}
          role="dialog"
          aria-modal="true"
          aria-label="Photo preview"
          onClick={(e) => {
            if (e.target === e.currentTarget) setLightboxSrc("");
          }}
        >
          <button
            type="button"
            id="lightboxClose"
            className="btn btn-primary"
            style={{ position: "absolute", top: 16, right: 16 }}
            onClick={() => setLightboxSrc("")}
          >
            Close
          </button>
          <img
            id="lightboxImg"
            src={lightboxSrc}
            alt="Archive photo"
            style={{ maxWidth: "100%", maxHeight: "86vh", border: "2px solid var(--paint)", objectFit: "contain" }}
          />
        </div>
      )}
    </>
  );
}
