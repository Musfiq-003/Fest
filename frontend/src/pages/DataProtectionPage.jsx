import React from "react";
import { Link } from "react-router-dom";

export default function DataProtectionPage() {
  return (
    <>
      <section className="bg-band section-pad--tight rule-heavy-bottom">
        <div className="container-narrow">
          <h1 className="t-section">Data Protection</h1>
          <p className="t-lead t-muted" style={{ marginTop: 10 }}>
            How Dr. M I Patwari National Fest - 2027 handles participant, payment, and assessment records.
          </p>
        </div>
      </section>

      <section className="section-pad--tight bg-poster">
        <div className="container-narrow">
          <div style={{ borderTop: "2px solid var(--hoarding)" }}>
            <article style={{ padding: "24px 0", borderBottom: "1px solid var(--concrete)" }}>
              <h2 className="t-row">1. Registration Data</h2>
              <p className="t-body t-muted" style={{ marginTop: 8 }}>
                Team names, participant identities, student IDs, contact numbers, T-shirt sizing, and transaction IDs
                are collected strictly for competition verification and event logistics.
              </p>
            </article>
            <article style={{ padding: "24px 0", borderBottom: "1px solid var(--concrete)" }}>
              <h2 className="t-row">2. Portal &amp; Exam Sessions</h2>
              <p className="t-body t-muted" style={{ marginTop: 8 }}>
                Portal authentication relies on signed HTTP-only cookies. Online MCQ window-focus events are recorded
                solely to uphold fair competition and allow organizer review.
              </p>
            </article>
            <article style={{ padding: "24px 0", borderBottom: "1px solid var(--concrete)" }}>
              <h2 className="t-row">3. Corrections &amp; Removal</h2>
              <p className="t-body t-muted" style={{ marginTop: 8 }}>
                To request updates or data deletion after the fest concludes, contact any listed coordinator on the{" "}
                <Link to="/support/" style={{ textDecoration: "underline", fontWeight: 700, color: "var(--seat)" }}>
                  Support
                </Link>{" "}
                page.
              </p>
            </article>
          </div>
        </div>
      </section>
    </>
  );
}
