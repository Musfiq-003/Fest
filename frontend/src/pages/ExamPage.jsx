import React, { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { apiGet, apiPost } from "../api";
import { useAuth } from "../context/AuthContext";

export default function ExamPage() {
  const { contestId } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const startParam = searchParams.get("start") === "1";
  const navigate = useNavigate();
  const { showFlash } = useAuth();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [answers, setAnswers] = useState({});
  const [remainingSecs, setRemainingSecs] = useState(null);
  const submittingRef = useRef(false);

  const loadExam = useCallback(
    async (withStart = false) => {
      setLoading(true);
      try {
        const suffix = withStart ? "?start=1" : "";
        const res = await apiGet(`/api/portal/exam/${contestId}/${suffix}`);
        setData(res);
        setAnswers(res.selected_answers || {});
        if (res.attempt && !res.attempt.is_locked && !res.attempt.submitted_at) {
          setRemainingSecs((res.duration_mins || 30) * 60);
        } else {
          setRemainingSecs(null);
        }
      } catch (err) {
        if (err.status === 401) {
          navigate(`/login/?next=/portal/exam/${contestId}/`, { replace: true });
        } else {
          showFlash(err.message || "Unable to open exam.", "error");
          navigate("/portal/", { replace: true });
        }
      } finally {
        setLoading(false);
      }
    },
    [contestId, navigate, showFlash]
  );

  useEffect(() => {
    loadExam(startParam);
  }, [loadExam, startParam]);

  const submitAnswers = useCallback(async () => {
    if (submittingRef.current) return;
    submittingRef.current = true;
    try {
      const res = await apiPost(`/api/portal/exam/${contestId}/`, { answers });
      if (res.message) showFlash(res.message, "ok");
      await loadExam(false);
    } catch (err) {
      showFlash(err.message || "Submission failed.", "error");
    } finally {
      submittingRef.current = false;
    }
  }, [contestId, answers, loadExam, showFlash]);

  const attempt = data?.attempt;
  const isActiveAttempt = Boolean(
    data?.cfg?.is_published && data?.questions?.length && attempt && !attempt.is_locked && !attempt.submitted_at
  );

  useEffect(() => {
    if (!isActiveAttempt || remainingSecs === null) return;
    const iv = setInterval(() => {
      setRemainingSecs((prev) => {
        if (prev === null) return null;
        if (prev <= 1) {
          clearInterval(iv);
          submitAnswers();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(iv);
  }, [isActiveAttempt, remainingSecs !== null, submitAnswers]);

  useEffect(() => {
    if (!isActiveAttempt) return;
    const onVisChange = () => {
      if (document.hidden && !submittingRef.current) {
        submittingRef.current = true;
        apiPost(`/api/portal/exam/${contestId}/lock/`, {
          reason: "Tab switch detected during active assessment",
        }).finally(() => {
          submittingRef.current = false;
          loadExam(false);
        });
      }
    };
    document.addEventListener("visibilitychange", onVisChange);
    return () => document.removeEventListener("visibilitychange", onVisChange);
  }, [isActiveAttempt, contestId, loadExam]);

  if (loading || !data) {
    return (
      <section className="section-pad bg-poster">
        <div className="container-narrow">
          <p className="t-label">Loading assessment...</p>
        </div>
      </section>
    );
  }

  const { contest, cfg, exam_rules: examRules = [], questions = [], duration_mins: durationMins, reg } = data;
  const minsLeft = remainingSecs !== null ? Math.floor(remainingSecs / 60) : durationMins;
  const secsLeft = remainingSecs !== null ? remainingSecs % 60 : 0;

  return (
    <>
      <section className="bg-seat on-dark section-pad--tight rule-heavy-bottom">
        <div className="container-narrow">
          <h1 className="t-section" style={{ color: "var(--paint)" }}>
            {contest.title}
          </h1>
          <p className="t-body" style={{ color: "var(--blush)", marginTop: 8 }}>
            Online MCQ Assessment · Tracking Code <strong>{reg.tracking_code}</strong>
          </p>
        </div>
      </section>

      <section className="section-pad--tight bg-poster">
        <div className="container-narrow">
          {!cfg.is_published || !questions.length ? (
            <div className="poster-card poster-card--heavy">
              <h2 className="t-row">Assessment Not Published</h2>
              <p className="t-body t-muted">This exam is not currently open.</p>
              <Link to="/portal/" className="btn btn-outline" style={{ alignSelf: "flex-start" }}>
                Back to Portal
              </Link>
            </div>
          ) : attempt && attempt.is_locked ? (
            <div className="poster-card poster-card--heavy" style={{ borderColor: "var(--taken)" }}>
              <span className="flag flag-red" style={{ alignSelf: "flex-start" }}>
                Locked
              </span>
              <h2 className="t-band">Session Locked</h2>
              <p className="t-body">Reason: {attempt.lock_reason || "Tab switch or focus loss detected."}</p>
              <p className="t-body t-muted">Contact an organizer to review and unlock your attempt.</p>
              <Link to="/portal/" className="btn btn-outline" style={{ alignSelf: "flex-start" }}>
                Back to Portal
              </Link>
            </div>
          ) : attempt && attempt.submitted_at ? (
            <div className="poster-card poster-card--heavy" style={{ gap: 20 }}>
              <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
                <div>
                  <span className="flag flag-ok">Submitted</span>
                  <h2 className="t-band" style={{ marginTop: 10 }}>
                    Score: {attempt.score} / {attempt.total_marks}
                  </h2>
                </div>
                <Link to="/portal/" className="btn btn-hoarding">
                  Back to Portal
                </Link>
              </div>

              {cfg.answers_published ? (
                <div style={{ borderTop: "2px solid var(--hoarding)" }}>
                  {questions.map((q, idx) => {
                    const chosen = answers[String(q.id)] || "";
                    return (
                      <div key={q.id} style={{ padding: "14px 0", borderBottom: "1px solid var(--concrete)" }}>
                        <strong>
                          Q{idx + 1}. {q.question_text}
                        </strong>
                        <div style={{ display: "flex", gap: 16, marginTop: 6, fontSize: 14 }}>
                          <span>
                            Selected: <strong>{chosen || "Unanswered"}</strong>
                          </span>
                          <span style={{ color: "var(--success)", fontWeight: 700 }}>Correct: {q.correct_option}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="t-body t-muted">Answer key review will be visible once published by organizers.</p>
              )}
            </div>
          ) : !attempt ? (
            <div className="poster-card poster-card--heavy" style={{ gap: 22 }}>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 32, paddingBottom: 16, borderBottom: "1px solid var(--concrete)" }}>
                <div>
                  <span className="t-label t-red" style={{ display: "block" }}>
                    Questions
                  </span>
                  <strong className="t-row">{questions.length} MCQs</strong>
                </div>
                <div>
                  <span className="t-label t-red" style={{ display: "block" }}>
                    Duration
                  </span>
                  <strong className="t-row">{durationMins} Minutes</strong>
                </div>
              </div>

              {cfg.tab_switch_warning && (
                <div className="alert alert-warn">
                  <strong>Warning:</strong> {cfg.tab_switch_warning}
                </div>
              )}

              <div>
                <h2 className="t-row" style={{ marginBottom: 10 }}>
                  Examination Rules
                </h2>
                <ul style={{ margin: 0, paddingLeft: 20, display: "flex", flexDirection: "column", gap: 8 }}>
                  {examRules.map((r, i) => (
                    <li key={i}>{r}</li>
                  ))}
                </ul>
              </div>

              <div style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
                <button
                  type="button"
                  onClick={() => setSearchParams({ start: "1" })}
                  className="btn btn-primary btn-mobile-full"
                >
                  Start Exam Now &rarr;
                </button>
                <Link to="/portal/" className="btn btn-outline btn-mobile-full">
                  Cancel
                </Link>
              </div>
            </div>
          ) : (
            <>
              <div
                className="bg-hoarding on-dark"
                style={{
                  padding: "14px 20px",
                  marginBottom: 24,
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  position: "sticky",
                  top: 8,
                  zIndex: 20,
                }}
              >
                <strong className="t-label" style={{ color: "var(--paint)" }}>
                  Active Attempt · {questions.length} Questions
                </strong>
                <span
                  id="examTimer"
                  className="t-row t-yellow"
                  style={{ fontSize: 28, color: remainingSecs <= 60 ? "var(--flush)" : undefined }}
                >
                  {String(minsLeft).padStart(2, "0")}:{String(secsLeft).padStart(2, "0")}
                </span>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  submitAnswers();
                }}
                id="examForm"
                style={{ display: "flex", flexDirection: "column", gap: 20 }}
              >
                {questions.map((q, idx) => (
                  <fieldset key={q.id} className="poster-card" style={{ margin: 0 }}>
                    <legend className="t-label t-red" style={{ padding: "0 6px" }}>
                      Question {idx + 1} · {q.marks} pt
                    </legend>
                    <p style={{ margin: 0, fontSize: 17, fontWeight: 700 }}>{q.question_text}</p>
                    {q.question_image && (
                      <img
                        src={q.question_image}
                        alt={`Question ${idx + 1}`}
                        style={{ maxHeight: 260, objectFit: "contain", alignSelf: "flex-start", border: "1px solid var(--concrete)" }}
                      />
                    )}
                    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                      {[
                        ["A", q.option_a],
                        ["B", q.option_b],
                        ["C", q.option_c],
                        ["D", q.option_d],
                      ].map(([optKey, optVal]) => (
                        <label
                          key={optKey}
                          className="check-row"
                          style={{ padding: "10px 12px", border: "1px solid var(--concrete)", background: "var(--poster)" }}
                        >
                          <input
                            type="radio"
                            name={`q_${q.id}`}
                            value={optKey}
                            checked={answers[String(q.id)] === optKey}
                            onChange={() => setAnswers((prev) => ({ ...prev, [String(q.id)]: optKey }))}
                          />
                          <span>
                            <strong style={{ marginRight: 8 }}>{optKey}.</strong>
                            {optVal}
                          </span>
                        </label>
                      ))}
                    </div>
                  </fieldset>
                ))}

                <div style={{ display: "flex", justifyContent: "flex-end" }}>
                  <button type="submit" className="btn btn-primary btn-mobile-full">
                    Submit Answers &rarr;
                  </button>
                </div>
              </form>
            </>
          )}
        </div>
      </section>
    </>
  );
}
