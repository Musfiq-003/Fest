import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { apiGet, apiPost } from "../api";
import { useAuth } from "../context/AuthContext";

export default function PortalPage() {
  const navigate = useNavigate();
  const { logout, showFlash } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [newPassword, setNewPassword] = useState("");
  const [pwSaving, setPwSaving] = useState(false);

  useEffect(() => {
    apiGet("/api/portal/")
      .then((res) => {
        if (res.redirect_to) {
          navigate(res.redirect_to, { replace: true });
          return;
        }
        setData(res);
      })
      .catch(() => {
        navigate("/login/?next=/portal/", { replace: true });
      })
      .finally(() => setLoading(false));
  }, [navigate]);

  const handleSignOut = async () => {
    await logout();
    navigate("/");
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setPwSaving(true);
    try {
      const res = await apiPost("/api/portal/change-password/", { new_password: newPassword });
      setNewPassword("");
      showFlash(res.message || "Password updated successfully.", "ok");
    } catch (err) {
      showFlash(err.message || "Failed to update password.", "error");
    } finally {
      setPwSaving(false);
    }
  };

  if (loading || !data) {
    return (
      <section className="section-pad bg-poster">
        <div className="container">
          <p className="t-label">Loading portal...</p>
        </div>
      </section>
    );
  }

  const { user, reg, members = [], exam_cfg: examCfg, q_count: qCount, attempt } = data;

  return (
    <>
      <section className="bg-hoarding on-dark section-pad--tight rule-heavy-bottom">
        <div className="container">
          <div style={{ display: "flex", flexWrap: "wrap", alignItems: "flex-end", justifyContent: "space-between", gap: 16 }}>
            <div>
              <span className="t-label t-yellow">Participant Portal</span>
              <h1 className="t-section" style={{ marginTop: 6 }}>
                {user?.full_name || user?.username}
              </h1>
              <p className="t-body" style={{ color: "var(--concrete)", marginTop: 6 }}>
                Tracking Code: <strong>{user?.username}</strong>
              </p>
            </div>
            <button type="button" onClick={handleSignOut} className="btn btn-outline-light">
              Sign out
            </button>
          </div>
        </div>
      </section>

      <section className="section-pad--tight bg-poster">
        <div className="container">
          {reg ? (
            <div className="grid-2" style={{ alignItems: "start" }}>
              <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
                <div className="poster-card poster-card--heavy">
                  <div
                    style={{
                      display: "flex",
                      flexWrap: "wrap",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: 12,
                      paddingBottom: 14,
                      borderBottom: "2px dotted var(--hoarding)",
                    }}
                  >
                    <div>
                      <span className="t-label t-red">Ticket</span>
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

                  <div className="grid-2" style={{ gap: 14 }}>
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
                      <span className="t-label t-muted">Team</span>
                      <div>
                        <strong>{reg.team_name}</strong>
                      </div>
                    </div>
                    <div>
                      <span className="t-label t-muted">Leader</span>
                      <div>{reg.leader_name}</div>
                    </div>
                    <div>
                      <span className="t-label t-muted">Institution</span>
                      <div>
                        {reg.institution} ({reg.department})
                      </div>
                    </div>
                    <div>
                      <span className="t-label t-muted">Payment</span>
                      <div>
                        {reg.payment_method === "free" || reg.fee_amount === 0
                          ? "Free Stage"
                          : `${String(reg.payment_method).toUpperCase()} · ৳${reg.fee_amount}`}
                      </div>
                    </div>
                    <div>
                      <span className="t-label t-muted">Venue &amp; Date</span>
                      <div>
                        {reg.contest_venue} · {reg.contest_event_date}
                      </div>
                    </div>
                  </div>

                  {reg.admin_note && (
                    <div className="alert alert-warn">
                      <strong>Organizer Note:</strong> {reg.admin_note}
                    </div>
                  )}
                </div>

                {members.length > 0 && (
                  <div className="poster-card">
                    <h2 className="t-row">Team Roster ({reg.member_count})</h2>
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
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
                {examCfg && Boolean(examCfg.is_published) && qCount > 0 && (
                  <div
                    className="bg-hoarding on-dark"
                    style={{
                      padding: 24,
                      border: "2px solid var(--hoarding)",
                      display: "flex",
                      flexDirection: "column",
                      gap: 16,
                    }}
                  >
                    <span className="flag flag-yellow" style={{ alignSelf: "flex-start" }}>
                      Assessment
                    </span>
                    <h2 className="t-band" style={{ color: "var(--paint)" }}>
                      Online MCQ Assessment
                    </h2>
                    <p className="t-body" style={{ color: "var(--concrete)" }}>
                      {qCount} multiple-choice question(s) configured for {reg.contest_title}.
                    </p>

                    {attempt && attempt.is_locked ? (
                      <>
                        <div className="alert alert-err">
                          <strong>Locked:</strong> {attempt.lock_reason || "Focus loss detected."}
                        </div>
                        <Link to={`/portal/exam/${reg.contest_id}/`} className="btn btn-outline-light">
                          View Status
                        </Link>
                      </>
                    ) : attempt && attempt.submitted_at ? (
                      <>
                        <div className="alert alert-ok">
                          <strong>
                            Submitted · Score: {attempt.score} / {attempt.total_marks}
                          </strong>
                        </div>
                        <Link to={`/portal/exam/${reg.contest_id}/`} className="btn btn-on-red">
                          Review Submission &rarr;
                        </Link>
                      </>
                    ) : attempt ? (
                      <Link to={`/portal/exam/${reg.contest_id}/`} className="btn btn-primary">
                        Resume Exam &rarr;
                      </Link>
                    ) : (
                      <Link to={`/portal/exam/${reg.contest_id}/`} className="btn btn-primary">
                        Open Instructions &rarr;
                      </Link>
                    )}
                  </div>
                )}

                <form onSubmit={handleChangePassword} className="poster-card">
                  <h2 className="t-row">Update Password</h2>
                  <p className="t-body t-muted" style={{ fontSize: 14 }}>
                    Set a custom password to replace your default tracking-code password.
                  </p>
                  <div className="field">
                    <label className="field-label" htmlFor="new_password">
                      New Password
                    </label>
                    <input
                      type="password"
                      id="new_password"
                      className="input"
                      minLength={4}
                      required
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="At least 4 characters"
                    />
                  </div>
                  <button type="submit" disabled={pwSaving} className="btn btn-hoarding" style={{ alignSelf: "flex-start" }}>
                    {pwSaving ? "Saving..." : "Save Password"}
                  </button>
                </form>
              </div>
            </div>
          ) : (
            <div className="poster-card">
              <p className="t-body t-muted">No registration linked to this account.</p>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
