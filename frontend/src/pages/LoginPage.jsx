import React, { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { apiPost } from "../api";
import { useAuth } from "../context/AuthContext";

const ROLES = [
  ["participant", "Participant"],
  ["manager", "Organizer"],
  ["teachers", "Faculty"],
];

export default function LoginPage() {
  const [searchParams] = useSearchParams();
  const nextUrl = searchParams.get("next") || "";
  const navigate = useNavigate();
  const { refreshBootstrap, showFlash } = useAuth();

  const [role, setRole] = useState("participant");
  const [trackingCode, setTrackingCode] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const res = await apiPost("/api/auth/login/", {
        tracking_code: trackingCode,
        role,
        password,
      });
      await refreshBootstrap();
      showFlash(`Signed in as ${res.user?.full_name || res.user?.username}.`, "ok");
      navigate(nextUrl || res.redirect_to || "/portal/");
    } catch (err) {
      setError(err.message || "Invalid credentials for the selected role.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="section-pad--tight bg-poster">
      <div className="container" style={{ maxWidth: 480 }}>
        <div style={{ marginBottom: 24 }}>
          <span className="t-label t-red">Portal Access</span>
          <h1 className="t-section" style={{ marginTop: 6 }}>
            Sign In
          </h1>
          <p className="t-body t-muted" style={{ marginTop: 8 }}>
            Participants sign in with their tracking code. Organizers and faculty select their respective role.
          </p>
        </div>

        {error && (
          <div className="alert alert-err" style={{ marginBottom: 20 }} role="alert">
            <strong>{error}</strong>
          </div>
        )}

        <form onSubmit={handleSubmit} className="poster-card poster-card--heavy" style={{ gap: 20 }}>
          <div className="field">
            <span className="field-label">Role</span>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3,minmax(0,1fr))", gap: 8 }}>
              {ROLES.map(([val, lbl]) => (
                <label key={val} style={{ cursor: "pointer" }}>
                  <input
                    type="radio"
                    name="role"
                    value={val}
                    checked={role === val}
                    onChange={() => setRole(val)}
                    className="sr-only"
                  />
                  <span
                    className={`filter-chip role-chip${role === val ? " is-active" : ""}`}
                    style={{ width: "100%", justifyContent: "center", padding: "8px 6px" }}
                  >
                    {lbl}
                  </span>
                </label>
              ))}
            </div>
          </div>

          <div className="field">
            <label className="field-label" htmlFor="tracking_code">
              Tracking Code / Username
            </label>
            <input
              type="text"
              id="tracking_code"
              className="input"
              required
              value={trackingCode}
              onChange={(e) => setTrackingCode(e.target.value)}
              placeholder="dmipn-XXXXXX or username"
              autoComplete="username"
            />
          </div>

          <div className="field">
            <label className="field-label" htmlFor="password">
              Password
            </label>
            <input
              type="password"
              id="password"
              className="input"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Password"
              autoComplete="current-password"
            />
            <span className="field-hint">Participants: initial password equals your tracking code.</span>
          </div>

          <button type="submit" disabled={submitting} className="btn btn-primary" style={{ width: "100%" }}>
            {submitting ? "Signing in..." : "Sign in \u2192"}
          </button>

          <div style={{ textAlign: "center", paddingTop: 12, borderTop: "1px solid var(--concrete)", fontSize: 14 }}>
            New team?{" "}
            <Link to="/register/" style={{ fontWeight: 700, color: "var(--seat)", textDecoration: "underline" }}>
              Register now
            </Link>
          </div>
        </form>
      </div>
    </section>
  );
}
