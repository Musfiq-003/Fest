import React, { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { apiDelete, apiGet, apiPost } from "../../api";
import { useAuth } from "../../context/AuthContext";

export default function ManageSponsors() {
  const { showFlash } = useAuth();
  const [data, setData] = useState({ sections: [], sponsors: [] });

  const load = useCallback(() => {
    apiGet("/api/manage/sponsors/")
      .then((res) => setData({ sections: res.sections || [], sponsors: res.sponsors || [] }))
      .catch(() => {});
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleDeleteSection = async (secId) => {
    try {
      await apiDelete(`/api/manage/sponsors/sections/${secId}/`);
      showFlash("Sponsor section deleted.", "ok");
      load();
    } catch (err) {
      showFlash(err.message || "Delete failed.", "error");
    }
  };

  const handleToggleSponsor = async (spId) => {
    try {
      await apiPost(`/api/manage/sponsors/items/${spId}/toggle/`, {});
      load();
    } catch (err) {
      showFlash(err.message || "Toggle failed.", "error");
    }
  };

  const handleDeleteSponsor = async (spId) => {
    try {
      await apiDelete(`/api/manage/sponsors/items/${spId}/`);
      showFlash("Sponsor removed.", "ok");
      load();
    } catch (err) {
      showFlash(err.message || "Delete failed.", "error");
    }
  };

  return (
    <>
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "flex-end", gap: 16, marginBottom: 24 }}>
        <h1 className="t-band">Sponsors</h1>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <Link to="/fest-manage/sponsors/section/new/" className="btn btn-outline">
            New Section
          </Link>
          <Link to="/fest-manage/sponsors/new/" className="btn btn-primary">
            Add Sponsor &rarr;
          </Link>
        </div>
      </div>

      <h2 className="t-row" style={{ marginBottom: 12 }}>
        Sections
      </h2>
      <div className="table-wrap" style={{ marginBottom: 28 }}>
        <table className="data-table">
          <thead>
            <tr>
              <th>Title</th>
              <th>Order</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {data.sections.map((s) => (
              <tr key={s.id}>
                <td>
                  <strong>{s.title}</strong>
                </td>
                <td>{s.sort_order}</td>
                <td>
                  <span className={`flag ${s.is_active ? "flag-ok" : "flag-black"}`}>{s.is_active ? "Active" : "Hidden"}</span>
                </td>
                <td>
                  <div style={{ display: "flex", gap: 8 }}>
                    <Link to={`/fest-manage/sponsors/section/${s.id}/edit/`} className="flag flag-band">
                      Edit
                    </Link>
                    <button
                      type="button"
                      onClick={() => handleDeleteSection(s.id)}
                      className="btn btn-danger"
                      style={{ minHeight: 36, padding: "0 10px" }}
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

      <h2 className="t-row" style={{ marginBottom: 12 }}>
        All Sponsors
      </h2>
      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>Logo</th>
              <th>Name</th>
              <th>Section</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {data.sponsors.map((sp) => (
              <tr key={sp.id}>
                <td>
                  {sp.logo && (
                    <img
                      src={sp.logo}
                      alt={sp.name}
                      style={{ width: 44, height: 44, objectFit: "contain", border: "1px solid var(--concrete)", background: "var(--paint)" }}
                    />
                  )}
                </td>
                <td>
                  <strong>{sp.name}</strong>
                </td>
                <td>{sp.section_title || "—"}</td>
                <td>
                  <button
                    type="button"
                    onClick={() => handleToggleSponsor(sp.id)}
                    className={`flag ${sp.is_active ? "flag-ok" : "flag-black"}`}
                    style={{ border: "none", cursor: "pointer" }}
                  >
                    {sp.is_active ? "Active" : "Hidden"}
                  </button>
                </td>
                <td>
                  <div style={{ display: "flex", gap: 8 }}>
                    <Link to={`/fest-manage/sponsors/${sp.id}/edit/`} className="flag flag-band">
                      Edit
                    </Link>
                    <button
                      type="button"
                      onClick={() => handleDeleteSponsor(sp.id)}
                      className="btn btn-danger"
                      style={{ minHeight: 36, padding: "0 10px" }}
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
