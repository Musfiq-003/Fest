import React from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const FALLBACK_SECTIONS = [
  {
    title: "1. Registration Data",
    body: "Team names, participant identities, student IDs, contact numbers, T-shirt sizing, and transaction IDs are collected strictly for competition verification and event logistics.",
  },
  {
    title: "2. Portal & Exam Sessions",
    body: "Portal authentication relies on signed HTTP-only cookies. Online MCQ window-focus events are recorded solely to uphold fair competition and allow organizer review.",
  },
  {
    title: "3. Corrections & Removal",
    body: "To request updates or data deletion after the fest concludes, contact any listed coordinator on the Support page.",
  },
];

export default function DataProtectionPage() {
  const { site_config } = useAuth();
  const cfg = site_config || {};
  const sections =
    Array.isArray(cfg.data_protection_sections) && cfg.data_protection_sections.length > 0
      ? cfg.data_protection_sections
      : FALLBACK_SECTIONS;

  return (
    <>
      <section className="bg-band section-pad--tight rule-heavy-bottom">
        <div className="container-narrow">
          <h1 className="t-section">{cfg.data_protection_title || "Data Protection"}</h1>
          <p className="t-lead t-muted" style={{ marginTop: 10 }}>
            {cfg.data_protection_subtitle ||
              "How Dr. M I Patwari National Fest - 2027 handles participant, payment, and assessment records."}
          </p>
        </div>
      </section>

      <section className="section-pad--tight bg-poster">
        <div className="container-narrow">
          <div style={{ borderTop: "2px solid var(--hoarding)" }}>
            {sections.map((sec, idx) => (
              <article key={idx} style={{ padding: "24px 0", borderBottom: "1px solid var(--concrete)" }}>
                <h2 className="t-row">{sec.title}</h2>
                <p className="t-body t-muted" style={{ marginTop: 8, whiteSpace: "pre-line" }}>
                  {sec.body}{" "}
                  {idx === sections.length - 1 && (
                    <Link to="/support/" style={{ textDecoration: "underline", fontWeight: 700, color: "var(--seat)" }}>
                      Support Desk &rarr;
                    </Link>
                  )}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
