import React, { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { apiDelete, apiGet } from "../../api";
import { useAuth } from "../../context/AuthContext";

export default function ManageAntiquities() {
  const { showFlash } = useAuth();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(() => {
    apiGet("/api/manage/antiquities/")
      .then((res) => setItems(res.antiquities || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleDelete = async (id, title) => {
    if (!window.confirm(`Delete archive entry "${title}"?`)) return;
    try {
      await apiDelete(`/api/manage/antiquities/${id}/`);
      showFlash("Archive entry deleted.", "ok");
      load();
    } catch (err) {
      showFlash(err.message || "Delete failed.", "error");
    }
  };

  return (
    <>
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "space-between",
          alignItems: "flex-end",
          gap: 16,
          marginBottom: 24,
        }}
      >
        <h1 className="t-band">Antiquity Archive</h1>
        <Link to="/fest-manage/antiquities/new/" className="btn btn-primary">
          Add Archive Entry &rarr;
        </Link>
      </div>

      {loading ? (
        <p className="t-label">Loading archive entries...</p>
      ) : items.length > 0 ? (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Title</th>
                <th>Photos</th>
                <th>Order</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.id}>
                  <td>
                    <strong>{item.title}</strong>
                    {item.description && (
                      <div className="field-hint" style={{ maxWidth: 420 }}>
                        {item.description.slice(0, 120)}
                        {item.description.length > 120 ? "..." : ""}
                      </div>
                    )}
                  </td>
                  <td>{(item.images || []).length} photos</td>
                  <td>{item.sort_order}</td>
                  <td>
                    <div style={{ display: "flex", gap: 8 }}>
                      <Link to={`/fest-manage/antiquities/${item.id}/edit/`} className="flag flag-band">
                        Edit
                      </Link>
                      <button
                        type="button"
                        onClick={() => handleDelete(item.id, item.title)}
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
      ) : (
        <div className="poster-card">
          <p className="t-body t-muted">No antiquity archive entries yet.</p>
        </div>
      )}
    </>
  );
}
