import React, { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { apiDelete, apiGet, apiPost } from "../../api";
import { useAuth } from "../../context/AuthContext";

export default function ManageRegistrationDetail() {
  const { regId } = useParams();
  const navigate = useNavigate();
  const { showFlash } = useAuth();

  const [data, setData] = useState(null);
  const [action, setAction] = useState("verify");
  const [adminNote, setAdminNote] = useState("");

  const load = useCallback(() => {
    apiGet(`/api/manage/registrations/${regId}/`)
      .then((res) => {
        setData(res);
        const st = res.reg?.status;
        const map = { verified: "verify", payment_checking: "checking", pending: "pending", rejected: "reject" };
        setAction(map[st] || "verify");
        setAdminNote(res.reg?.admin_note || "");
      })
      .catch(() => {
        navigate("/fest-manage/registrations/", { replace: true });
      });
  }, [regId, navigate]);

  useEffect(() => {
    load();
  }, [load]);

  const handleSaveStatus = async (e) => {
    e.preventDefault();
    try {
      const res = await apiPost(`/api/manage/registrations/${regId}/status/`, { action, admin_note: adminNote });
      showFlash(res.message || "Status updated.", "ok");
      load();
    } catch (err) {
      showFlash(err.message || "Update failed.", "error");
    }
  };

  const handleDelete = async () => {
    if (!window.confirm("Delete registration permanently?")) return;
    try {
      const res = await apiDelete(`/api/manage/registrations/${regId}/`);
      showFlash(res.message || "Registration deleted.", "ok");
      navigate("/fest-manage/registrations/");
    } catch (err) {
      showFlash(err.message || "Delete failed.", "error");
    }
  };

  if (!data) {
    return <p className="t-label">Loading registration...</p>;
  }

  const { reg, members = [] } = data;

  return (
    <>
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 12, marginBottom: 20 }}>
        <div>
          <div className="t-label t-muted">
            <Link to="/fest-manage/registrations/">Registrations</Link> / {reg.tracking_code}
          </div>
          <h1 className="t-band" style={{ marginTop: 4 }}>
            {reg.team_name}
          </h1>
        </div>
        <span
          className={`flag ${
            reg.status === "verified" ? "flag-ok" : reg.status === "rejected" ? "flag-red" : "flag-yellow"
          }`}
        >
          {String(reg.status || "").replace(/_/g, " ")}
        </span>
      </div>

      <div className="grid-2" style={{ alignItems: "start" }}>
        <div className="poster-card poster-card--heavy">
          <h2 className="t-row">Details</h2>
          <div className="grid-2" style={{ gap: 14 }}>
            <div>
              <span className="t-label t-muted">Segment</span>
              <div>
                <strong>{reg.contest_title}</strong>
              </div>
            </div>
            <div>
              <span className="t-label t-muted">Submitted</span>
              <div>{reg.created_display}</div>
            </div>
            <div>
              <span className="t-label t-muted">Leader</span>
              <div>{reg.leader_name}</div>
            </div>
            <div>
              <span className="t-label t-muted">Email</span>
              <div>{reg.leader_email}</div>
            </div>
            <div>
              <span className="t-label t-muted">Phone</span>
              <div>{reg.leader_phone}</div>
            </div>
            <div>
              <span className="t-label t-muted">Student ID</span>
              <div>{reg.leader_student_id}</div>
            </div>
            <div>
              <span className="t-label t-muted">Institution</span>
              <div>{reg.institution}</div>
            </div>
            <div>
              <span className="t-label t-muted">Department</span>
              <div>{reg.department}</div>
            </div>
            {reg.leader_tshirt_size && (
              <div>
                <span className="t-label t-muted">T-Shirt</span>
                <div>{reg.leader_tshirt_size}</div>
              </div>
            )}
            <div>
              <span className="t-label t-muted">Payment</span>
              <div>
                {String(reg.payment_method || "").toUpperCase()} · ৳{reg.fee_amount} · {reg.transaction_id || "N/A"}
              </div>
            </div>
          </div>

          {members.length > 0 && (
            <div style={{ borderTop: "1px solid var(--concrete)", paddingTop: 14 }}>
              <h3 className="t-label t-red" style={{ margin: "0 0 8px" }}>
                Additional Members ({members.length})
              </h3>
              {members.map((m, idx) => (
                <div key={idx} style={{ padding: "8px 0", borderBottom: "1px solid var(--concrete)" }}>
                  <strong>{m.name}</strong>
                  <div className="field-hint">
                    {m.student_id} · {m.email} · {m.phone} · {m.institution} ({m.department})
                    {m.tshirt_size ? ` · ${m.tshirt_size}` : ""}
                  </div>
                </div>
              ))}
            </div>
          )}

          {reg.idea && (
            <div style={{ borderTop: "1px solid var(--concrete)", paddingTop: 14 }}>
              <h3 className="t-label t-red" style={{ margin: "0 0 6px" }}>
                Project Idea
              </h3>
              <p className="t-body">{reg.idea}</p>
            </div>
          )}
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <form onSubmit={handleSaveStatus} className="poster-card poster-card--heavy">
            <h2 className="t-row">Update Status</h2>
            <div className="field">
              <label className="field-label" htmlFor="actionSelect">
                Action
              </label>
              <select id="actionSelect" value={action} onChange={(e) => setAction(e.target.value)} className="select">
                <option value="verify">Verify</option>
                <option value="checking">Payment Checking</option>
                <option value="pending">Pending</option>
                <option value="reject">Reject</option>
              </select>
            </div>
            <div className="field">
              <label className="field-label" htmlFor="admin_note">
                Admin Note
              </label>
              <textarea id="admin_note" value={adminNote} onChange={(e) => setAdminNote(e.target.value)} className="textarea" />
            </div>
            <button type="submit" className="btn btn-primary">
              Save Status &rarr;
            </button>
          </form>

          <div className="poster-card">
            <h2 className="t-row t-red">Delete Record</h2>
            <button type="button" onClick={handleDelete} className="btn btn-danger" style={{ alignSelf: "flex-start" }}>
              Delete Registration
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
