import React, { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { apiDelete, apiGet } from "../../api";
import { useAuth } from "../../context/AuthContext";

export default function ManageSupportInfos() {
  const { showFlash } = useAuth();
  const [supportInfos, setSupportInfos] = useState([]);

  const load = useCallback(() => {
    apiGet("/api/manage/support-infos/")
      .then((res) => setSupportInfos(res.support_infos || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleDelete = async (id) => {
    await apiDelete(`/api/manage/support-infos/${id}/`);
    showFlash("Support contact deleted.", "ok");
    load();
  };

  return (
    <>
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "flex-end", gap: 16, marginBottom: 24 }}>
        <h1 className="t-band">Support Contacts</h1>
        <Link to="/fest-manage/support-infos/new/" className="btn btn-primary">
          Add Coordinator &rarr;
        </Link>
      </div>

      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Contact</th>
              <th>Segments</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {supportInfos.map((s) => (
              <tr key={s.id}>
                <td>
                  <strong>{s.name}</strong>
                </td>
                <td>
                  {s.phone}
                  <div className="field-hint">{s.email}</div>
                </td>
                <td>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
                    {(s.segments || []).map((seg, i) => (
                      <span key={i} className="flag flag-band">
                        {seg}
                      </span>
                    ))}
                  </div>
                </td>
                <td>
                  <span className={`flag ${s.is_active ? "flag-ok" : "flag-black"}`}>{s.is_active ? "Active" : "Hidden"}</span>
                </td>
                <td>
                  <div style={{ display: "flex", gap: 8 }}>
                    <Link to={`/fest-manage/support-infos/${s.id}/edit/`} className="flag flag-band">
                      Edit
                    </Link>
                    <button
                      type="button"
                      onClick={() => handleDelete(s.id)}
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
