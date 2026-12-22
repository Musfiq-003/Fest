import React, { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { apiGet } from "../api";

export default function TrackPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const codeParam = searchParams.get("code") || "";
  const justRegistered = searchParams.get("registered") === "1";

  const [inputCode, setInputCode] = useState(codeParam);
  const [result, setResult] = useState({ code: "", reg: null, members: [], not_found: false });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setInputCode(codeParam);
    if (!codeParam.trim()) {
      setResult({ code: "", reg: null, members: [], not_found: false });
      return;
    }
    setLoading(true);
    apiGet(`/api/track/?code=${encodeURIComponent(codeParam.trim())}`)
      .then((res) => setResult(res))
      .finally(() => setLoading(false));
  }, [codeParam]);

  const handleSubmit = (e) => {
    e.preventDefault();
    const cleaned = inputCode.trim();
    if (!cleaned) return;
    setSearchParams({ code: cleaned });
  };

  const { reg, members, not_found: notFound, code } = result;

  return (
    <>
      <section className="bg-band section-pad--tight rule-heavy-bottom">
        <div className="container-narrow">
          <h1 className="t-section">Track Ticket</h1>
          <p className="t-lead t-muted" style={{ marginTop: 10 }}>
            Enter your registration tracking code to verify payment status and team details.
          </p>

          <form onSubmit={handleSubmit} style={{ display: "flex", flexWrap: "wrap", gap: 12, marginTop: 24 }}>
            <label htmlFor="trackCodeInput" className="sr-only">
              Tracking Code
            </label>
            <input
              id="trackCodeInput"
              type="text"
              value={inputCode}
              onChange={(e) => setInputCode(e.target.value)}
              className="input"
              style={{ flex: 1, minWidth: 220 }}
              placeholder="e.g. dmipn-XXXXXX"
              required
            />
            <button type="submit" className="btn btn-hoarding btn-mobile-full">
              Check Status &rarr;
            </button>
          </form>
        </div>
      </section>

      <section className="section-pad--tight bg-poster">
        <div className="container-narrow">
          {loading && <p className="t-label">Looking up registration...</p>}

          {justRegistered && reg && (
            <div className="alert alert-ok" style={{ marginBottom: 24 }}>
              <strong>Registration Submitted!</strong> Your tracking code <strong>{reg.tracking_code}</strong> is both
              your username and initial password for the{" "}
              <Link to="/login/" style={{ textDecoration: "underline", color: "var(--seat)", fontWeight: 700 }}>
                Participant Portal
              </Link>
              .
            </div>
          )}

          {notFound && (
            <div className="alert alert-err" role="alert">
              No registration found for tracking code <strong>{code}</strong>. Check your spelling and try again.
            </div>
          )}

          {reg && (
            <article className="poster-card poster-card--heavy" style={{ gap: 24, boxShadow: "var(--shadow-ticket)" }}>
              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 16,
                  paddingBottom: 16,
                  borderBottom: "2px dotted var(--hoarding)",
                }}
              >
                <div>
                  <span className="t-label t-red">Admit Code</span>
                  <h2 className="t-band" style={{ marginTop: 4 }}>
                    {reg.tracking_code}
                  </h2>
                </div>
                <span
                  className={`flag ${
                    reg.status === "verified" ? "flag-ok" : reg.status === "rejected" ? "flag-red" : "flag-yellow"
                  }`}
                >
                  {String(reg.status || "").replace(/_/g, " ").toUpperCase()}
                </span>
              </div>

              <div className="grid-2" style={{ gap: 16 }}>
                <div>
                  <span className="t-label t-muted">Segment</span>
                  <div>
                    <strong>
                      <Link to={`/contests/${reg.contest_slug}/`} style={{ textDecoration: "underline" }}>
                        {reg.contest_title}
                      </Link>
                    </strong>
                  </div>
                </div>
                <div>
                  <span className="t-label t-muted">Team Name</span>
                  <div>
                    <strong>{reg.team_name}</strong>
                  </div>
                </div>
                <div>
                  <span className="t-label t-muted">Team Leader</span>
                  <div>
                    {reg.leader_name} ({reg.leader_student_id})
                  </div>
                </div>
                <div>
                  <span className="t-label t-muted">Institution</span>
                  <div>
                    {reg.institution} · {reg.department}
                  </div>
                </div>
                <div>
                  <span className="t-label t-muted">Payment</span>
                  <div>
                    {reg.payment_method === "free" || reg.fee_amount === 0
                      ? "Free Stage"
                      : `${String(reg.payment_method).toUpperCase()} · ৳${reg.fee_amount}${
                          reg.transaction_id ? ` · ${reg.transaction_id}` : ""
                        }`}
                  </div>
                </div>
                <div>
                  <span className="t-label t-muted">Submitted</span>
                  <div>{reg.created_display}</div>
                </div>
              </div>

              {members && members.length > 0 && (
                <div style={{ paddingTop: 16, borderTop: "1px solid var(--concrete)" }}>
                  <h3 className="t-label t-red" style={{ margin: "0 0 10px" }}>
                    Team Roster ({reg.member_count})
                  </h3>
                  {members.map((m, i) => (
                    <div key={i} style={{ padding: "10px 0", borderBottom: "1px solid var(--concrete)" }}>
                      <strong>{m.name}</strong>
                      <div className="field-hint">
                        {m.student_id} · {m.institution} ({m.department})
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {reg.idea && (
                <div style={{ paddingTop: 16, borderTop: "1px solid var(--concrete)" }}>
                  <h3 className="t-label t-red" style={{ margin: "0 0 8px" }}>
                    Submitted Proposal
                  </h3>
                  <p className="t-body">{reg.idea}</p>
                </div>
              )}

              {reg.admin_note && (
                <div className="alert alert-warn">
                  <strong>Organizer Note:</strong> {reg.admin_note}
                </div>
              )}

              <div style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
                <Link to="/login/" className="btn btn-primary btn-mobile-full">
                  Sign in to Portal &rarr;
                </Link>
                <Link to={`/contests/${reg.contest_slug}/`} className="btn btn-outline btn-mobile-full">
                  Segment Rules
                </Link>
              </div>
            </article>
          )}
        </div>
      </section>
    </>
  );
}
