import React, { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { apiDelete, apiGet, apiPost } from "../../api";
import { useAuth } from "../../context/AuthContext";

export default function ManageContests() {
  const { showFlash } = useAuth();
  const [contests, setContests] = useState([]);

  const load = useCallback(() => {
    apiGet("/api/manage/contests/")
      .then((res) => setContests(res.contests || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleToggle = async (contestId) => {
    try {
      await apiPost(`/api/manage/contests/${contestId}/toggle/`, {});
      load();
    } catch (err) {
      showFlash(err.message || "Failed to toggle.", "error");
    }
  };

  const handleDelete = async (contestId, title) => {
    if (!window.confirm(`Delete segment "${title}" and its related registrations/questions?`)) return;
    try {
      await apiDelete(`/api/manage/contests/${contestId}/delete/`);
      showFlash("Segment deleted.", "ok");
      load();
    } catch (err) {
      showFlash(err.message || "Delete failed.", "error");
    }
  };

  return (
    <>
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "flex-end", justifyContent: "space-between", gap: 16, marginBottom: 24 }}>
        <h1 className="t-band">Segments &amp; Exams</h1>
        <Link to="/fest-manage/contests/new/" className="btn btn-primary">
          New Segment &rarr;
        </Link>
      </div>

      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>Title</th>
              <th>Team</th>
              <th>Fee / Prize</th>
              <th>Teams</th>
              <th>Registration</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {contests.map((c) => (
              <tr key={c.id}>
                <td>
                  <strong>{c.title}</strong>
                  <div className="field-hint">
                    {c.slug} · {c.is_active ? "Active" : "Hidden"}
                  </div>
                </td>
                <td>{c.team_label}</td>
                <td>
                  ৳{c.registration_fee} / ৳{Number(c.prize_pool || 0).toLocaleString()}
                </td>
                <td>
                  {c.total_registrations}
                  {c.max_slots ? ` / ${c.max_slots}` : ""}
                </td>
                <td>
                  <button
                    type="button"
                    onClick={() => handleToggle(c.id)}
                    className={`flag ${c.is_registration_open ? "flag-ok" : "flag-black"}`}
                    style={{ border: "none", cursor: "pointer" }}
                  >
                    {c.is_registration_open ? "Open" : "Closed"}
                  </button>
                </td>
                <td>
                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                    <Link to={`/fest-manage/contests/${c.id}/manage/`} className="flag flag-band">
                      Exam
                    </Link>
                    <Link to={`/fest-manage/contests/${c.id}/edit/`} className="flag flag-black">
                      Edit
                    </Link>
                    <button
                      type="button"
                      onClick={() => handleDelete(c.id, c.title)}
                      className="btn btn-danger"
                      style={{ minHeight: 30, padding: "0 8px", fontSize: 12 }}
                    >
                      Delete
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
