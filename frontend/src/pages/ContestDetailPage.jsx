import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { apiGet } from "../api";

export default function ContestDetailPage() {
  const { slug } = useParams();
  const [data, setData] = useState(null);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    let active = true;
    setNotFound(false);
    apiGet(`/api/contests/${encodeURIComponent(slug)}/`)
      .then((res) => {
        if (active) setData(res);
      })
      .catch(() => {
        if (active) setNotFound(true);
      });
    return () => {
      active = false;
    };
  }, [slug]);

  if (notFound) {
    return (
      <section className="section-pad bg-poster">
        <div className="container-narrow">
          <div className="poster-card poster-card--heavy">
            <h1 className="t-band">Segment Not Found</h1>
            <Link to="/contests/" className="btn btn-primary" style={{ alignSelf: "flex-start" }}>
              Browse All Segments &rarr;
            </Link>
          </div>
        </div>
      </section>
    );
  }

  if (!data) {
    return (
      <section className="section-pad bg-poster">
        <div className="container">
          <p className="t-label">Loading segment details...</p>
        </div>
      </section>
    );
  }

  const { contest, prizes = [], rules = [], supports = [], exam_cfg: examCfg, q_count: qCount, can_take_exam: canTakeExam } = data;
  const feeSteps = contest.fee_display
    ? contest.fee_display
        .split("·")
        .map((s) => s.trim())
        .filter(Boolean)
    : [];

  return (
    <>
      <section className="bg-seat on-dark section-pad--tight rule-heavy-bottom">
        <div className="container">
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 16 }}>
            <span className="flag flag-black">{contest.team_label}</span>
            {contest.is_registration_open ? (
              <span className="flag flag-yellow">Registration Open</span>
            ) : (
              <span className="flag flag-black">Registration Closed</span>
            )}
            {Boolean(contest.fixed_university) && <span className="flag flag-band">DIU Exclusive</span>}
          </div>

          <h1 className="t-stage" style={{ fontSize: "clamp(3rem,1.6rem + 5.5vw,6.2rem)", color: "var(--paint)" }}>
            {contest.title}
          </h1>
          <p className="t-lead" style={{ marginTop: 16, maxWidth: 700, color: "var(--blush)" }}>
            {contest.tagline}
          </p>

          <div style={{ display: "flex", flexWrap: "wrap", gap: 12, marginTop: 28 }}>
            {Boolean(contest.is_registration_open) && (
              <Link to={`/register/?contest=${contest.slug}`} className="btn btn-on-red btn-mobile-full">
                Register Now &rarr;
              </Link>
            )}
            {canTakeExam && (
              <Link to={`/portal/exam/${contest.id}/`} className="btn btn-hoarding btn-mobile-full">
                Start Online MCQ Exam &rarr;
              </Link>
            )}
            {contest.rules_book_url && (
              <a
                href={contest.rules_book_url}
                target="_blank"
                rel="noopener"
                className="btn btn-outline-light btn-mobile-full"
              >
                Rules Book &rarr;
              </a>
            )}
          </div>
        </div>
      </section>

      <section className="bg-band section-pad--tight rule-bottom">
        <div className="container">
          <div className="grid-4">
            <div className="poster-card">
              <span className="t-label t-red">Prize Pool</span>
              <strong className="t-row">৳{Number(contest.prize_pool || 0).toLocaleString()}</strong>
            </div>
            <div className="poster-card">
              <span className="t-label t-red">Entry Fee</span>
              {feeSteps.length > 0 ? (
                <div className="fee-list">
                  {feeSteps.map((step, i) =>
                    step.includes(":") ? (
                      <div key={i} className="fee-line">
                        <span className="t-muted">{step.split(":")[0].trim()}</span>
                        <strong>{step.slice(step.indexOf(":") + 1).trim()}</strong>
                      </div>
                    ) : (
                      <div key={i} className="fee-line">
                        <strong>{step}</strong>
                      </div>
                    )
                  )}
                </div>
              ) : (
                <strong className="t-row">
                  {contest.registration_fee === 0
                    ? "Free"
                    : `৳${Number(contest.registration_fee || 0).toLocaleString()}`}
                </strong>
              )}
            </div>
            <div className="poster-card">
              <span className="t-label t-red">Venue</span>
              <strong>{contest.venue}</strong>
            </div>
            <div className="poster-card">
              <span className="t-label t-red">Registration Deadline</span>
              <strong>{contest.deadline_display || "TBA"}</strong>
            </div>
          </div>
        </div>
      </section>

      <section className="section-pad--tight bg-poster">
        <div className="container">
          <div className="grid-2" style={{ gap: 40, alignItems: "start" }}>
            <div style={{ display: "flex", flexDirection: "column", gap: 36 }}>
              <div>
                <h2 className="t-band rule-heavy-bottom" style={{ paddingBottom: 10 }}>
                  Overview
                </h2>
                <div className="t-body" style={{ marginTop: 16, whiteSpace: "pre-line" }}>
                  {contest.description}
                </div>
              </div>

              {rules.length > 0 && (
                <div>
                  <h2 className="t-band rule-heavy-bottom" style={{ paddingBottom: 10 }}>
                    Rules &amp; Format
                  </h2>
                  <div>
                    {rules.map((rule) => (
                      <div key={rule.id} style={{ padding: "16px 0", borderBottom: "1px solid var(--concrete)" }}>
                        <strong className="t-row" style={{ fontSize: 20, display: "block" }}>
                          {rule.rule_title}
                        </strong>
                        <p className="t-body t-muted" style={{ marginTop: 6 }}>
                          {rule.rule_description}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <aside style={{ display: "flex", flexDirection: "column", gap: 24 }}>
              {prizes.length > 0 && (
                <div className="poster-card poster-card--prize">
                  <div className="prize-card-head">
                    <h2 className="t-row" style={{ color: "var(--paint)" }}>
                      Prize Breakdown
                    </h2>
                    <span className="flag flag-red">
                      ৳{Number(contest.prize_pool || 0).toLocaleString()} Total
                    </span>
                  </div>
                  <div>
                    {prizes.map((p) => (
                      <div key={p.id} className="prize-row">
                        <span style={{ fontWeight: 600, color: "var(--paint)" }}>{p.prize_name}</span>
                        <strong className="prize-amount">{p.prize_amount}</strong>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="poster-card">
                <h2 className="t-row">Eligibility</h2>
                <p className="t-body t-muted">{contest.eligibility}</p>
                <div
                  style={{
                    display: "flex",
                    gap: 16,
                    paddingTop: 10,
                    borderTop: "1px solid var(--concrete)",
                    fontSize: 14,
                  }}
                >
                  <span>
                    <strong>Team:</strong> {contest.team_label}
                  </span>
                  <span>
                    <strong>T-Shirt:</strong> {contest.is_tshirt ? "Included" : "No"}
                  </span>
                </div>
              </div>

              {examCfg && Boolean(examCfg.is_published) && qCount > 0 && (
                <div className="poster-card">
                  <h2 className="t-row">Online MCQ Exam</h2>
                  <p className="t-body t-muted">{qCount} question(s) configured for registered participants.</p>
                  {canTakeExam ? (
                    <Link to={`/portal/exam/${contest.id}/`} className="btn btn-primary">
                      Go to Exam &rarr;
                    </Link>
                  ) : (
                    <Link to="/login/" className="btn btn-outline">
                      Sign in with Tracking Code &rarr;
                    </Link>
                  )}
                </div>
              )}

              {supports.length > 0 && (
                <div className="poster-card">
                  <h2 className="t-row">Coordinators</h2>
                  {supports.map((s) => (
                    <div key={s.id} style={{ padding: "10px 0", borderTop: "1px solid var(--concrete)" }}>
                      <strong>{s.name}</strong>
                      <div style={{ fontSize: 14 }} className="t-muted">
                        {s.phone && (
                          <div>
                            <a href={`tel:${s.phone}`}>{s.phone}</a>
                          </div>
                        )}
                        {s.email && (
                          <div>
                            <a href={`mailto:${s.email}`}>{s.email}</a>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </aside>
          </div>
        </div>
      </section>
    </>
  );
}
