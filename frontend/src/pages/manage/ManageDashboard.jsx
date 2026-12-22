import React, { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { apiGet, apiPost } from "../../api";
import { useAuth } from "../../context/AuthContext";

export default function ManageDashboard() {
  const { showFlash } = useAuth();
  const [data, setData] = useState(null);

  const load = useCallback(() => {
    apiGet("/api/manage/dashboard/")
      .then((res) => setData(res))
      .catch(() => {});
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleStatusAction = async (regId, action) => {
    try {
      const res = await apiPost(`/api/manage/registrations/${regId}/status/`, { action });
      showFlash(res.message || "Status updated.", "ok");
      load();
    } catch (err) {
      showFlash(err.message || "Update failed.", "error");
    }
  };

  if (!data) {
    return <p className="t-label">Loading dashboard...</p>;
  }

  const { user, contests = [], total_regs = 0, pending_count = 0, verified_count = 0, verified_fees = 0, pending_queue = [] } = data;

  return (
    <>
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "flex-end", justifyContent: "space-between", gap: 16, marginBottom: 28 }}>
        <div>
          <span className="t-label t-red">Organizer Portal</span>
          <h1 className="t-band" style={{ marginTop: 4 }}>
            Dashboard
          </h1>
          <p className="t-body t-muted">Signed in as {user?.full_name || user?.username}</p>
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
          <a href="/api/manage/registrations/?export=csv" className="btn btn-outline">
            Export CSV
          </a>
          <Link to="/fest-manage/contests/new/" className="btn btn-primary">
            New Segment &rarr;
          </Link>
        </div>
      </div>

      <div className="grid-4" style={{ marginBottom: 36 }}>
        <div className="poster-card poster-card--heavy">
          <span className="t-label t-muted">Total Teams</span>
          <strong className="t-giant-num" style={{ fontSize: 56 }}>
            {total_regs}
          </strong>
        </div>
        <div className="poster-card poster-card--heavy">
          <span className="t-label t-red">Pending</span>
          <strong className="t-giant-num t-red" style={{ fontSize: 56 }}>
            {pending_count}
          </strong>
        </div>
        <div className="poster-card poster-card--heavy">
          <span className="t-label" style={{ color: "var(--success)" }}>
            Verified
          </span>
          <strong className="t-giant-num" style={{ fontSize: 56, color: "var(--success)" }}>
            {verified_count}
          </strong>
        </div>
        <div className="bg-hoarding on-dark" style={{ padding: 24, border: "2px solid var(--hoarding)", display: "flex", flexDirection: "column", gap: 12 }}>
          <span className="t-label" style={{ color: "var(--concrete)" }}>
            Verified Fees
          </span>
          <strong className="t-giant-num t-yellow" style={{ fontSize: 48 }}>
            ৳{Number(verified_fees).toLocaleString()}
          </strong>
        </div>
      </div>

      <div style={{ marginBottom: 36 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
          <h2 className="t-row">Segments</h2>
          <Link to="/fest-manage/contests/" className="t-label t-red">
            Manage All &rarr;
          </Link>
        </div>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Segment</th>
                <th>Teams</th>
                <th>Verified</th>
                <th>Pending</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {contests.map((c) => (
                <tr key={c.id}>
                  <td>
                    <strong>{c.title}</strong>
                  </td>
                  <td>
                    {c.total_registrations}
                    {c.max_slots ? ` / ${c.max_slots}` : ""}
                  </td>
                  <td>{c.verified_count}</td>
                  <td>{c.pending_count}</td>
                  <td>
                    <span className={`flag ${c.is_registration_open ? "flag-ok" : "flag-black"}`}>
                      {c.is_registration_open ? "Open" : "Closed"}
                    </span>
                  </td>
                  <td>
                    <div style={{ display: "flex", gap: 8 }}>
                      <Link to={`/fest-manage/contests/${c.id}/manage/`} className="flag flag-band">
                        Exam
                      </Link>
                      <Link to={`/fest-manage/contests/${c.id}/edit/`} className="flag flag-black">
                        Edit
                      </Link>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
          <h2 className="t-row">Pending Queue</h2>
          <Link to="/fest-manage/registrations/?status=pending" className="t-label t-red">
            View All &rarr;
          </Link>
        </div>
        {pending_queue.length > 0 ? (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Code</th>
                  <th>Team</th>
                  <th>Segment</th>
                  <th>Payment</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {pending_queue.map((r) => (
                  <tr key={r.id}>
                    <td>
                      <Link to={`/fest-manage/registrations/${r.id}/`} style={{ fontWeight: 700, textDecoration: "underline" }}>
                        {r.tracking_code}
                      </Link>
                    </td>
                    <td>
                      {r.team_name}
                      <div className="field-hint">{r.institution}</div>
                    </td>
                    <td>{r.contest_title}</td>
                    <td>
                      {String(r.payment_method || "").toUpperCase()} · {r.transaction_id || "—"}
                    </td>
                    <td>
                      <div style={{ display: "flex", gap: 6 }}>
                        <button
                          type="button"
                          onClick={() => handleStatusAction(r.id, "verify")}
                          className="flag flag-ok"
                          style={{ border: "none", cursor: "pointer" }}
                        >
                          Verify
                        </button>
                        <button
                          type="button"
                          onClick={() => handleStatusAction(r.id, "reject")}
                          className="flag flag-red"
                          style={{ border: "none", cursor: "pointer" }}
                        >
                          Reject
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="poster-card">
            <p className="t-body t-muted">No pending registrations in the queue.</p>
          </div>
        )}
      </div>
    </>
  );
}
