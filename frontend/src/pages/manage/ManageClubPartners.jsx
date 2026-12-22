import React, { useCallback, useEffect, useState } from "react";
import { apiGet, apiPost } from "../../api";
import { useAuth } from "../../context/AuthContext";

export default function ManageClubPartners() {
  const { showFlash } = useAuth();
  const [partners, setPartners] = useState([]);
  const [whatsappUrl, setWhatsappUrl] = useState("");

  const load = useCallback(() => {
    apiGet("/api/manage/club-partners/")
      .then((res) => {
        setPartners(res.partners || []);
        setWhatsappUrl(res.whatsapp_url || "");
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleSaveWhatsapp = async (e) => {
    e.preventDefault();
    try {
      const res = await apiPost("/api/manage/club-partners/", {
        form_type: "save_whatsapp",
        whatsapp_group_url: whatsappUrl,
      });
      showFlash(res.message || "WhatsApp group link updated.", "ok");
    } catch (err) {
      showFlash(err.message || "Failed.", "error");
    }
  };

  const handleAction = async (cpId, action) => {
    try {
      await apiPost(`/api/manage/club-partners/${cpId}/${action}/`, {});
      load();
    } catch (err) {
      showFlash(err.message || "Action failed.", "error");
    }
  };

  return (
    <>
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "flex-end", gap: 16, marginBottom: 24 }}>
        <h1 className="t-band">Club Partners</h1>
        <a href="/api/manage/club-partners/?export=csv" className="btn btn-outline">
          Export CSV
        </a>
      </div>

      <form onSubmit={handleSaveWhatsapp} className="poster-card poster-card--heavy" style={{ marginBottom: 24 }}>
        <div className="field">
          <label className="field-label" htmlFor="whatsapp_group_url">
            Partner WhatsApp Group URL
          </label>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
            <input
              type="url"
              id="whatsapp_group_url"
              className="input"
              style={{ flex: 1 }}
              value={whatsappUrl}
              onChange={(e) => setWhatsappUrl(e.target.value)}
            />
            <button type="submit" className="btn btn-primary">
              Save Link
            </button>
          </div>
        </div>
      </form>

      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>Logo</th>
              <th>Club &amp; University</th>
              <th>Representative</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {partners.length > 0 ? (
              partners.map((p) => (
                <tr key={p.id}>
                  <td>
                    {p.logo && (
                      <img
                        src={p.logo}
                        alt={p.club_name}
                        style={{ width: 44, height: 44, objectFit: "contain", border: "1px solid var(--concrete)", background: "var(--paint)" }}
                      />
                    )}
                  </td>
                  <td>
                    <strong>{p.club_name}</strong>
                    <div className="field-hint">{p.university_name}</div>
                  </td>
                  <td>
                    {p.representative_name}
                    <div className="field-hint">
                      {p.phone} · {p.email}
                    </div>
                  </td>
                  <td>
                    <span className={`flag ${p.is_approved ? "flag-ok" : "flag-yellow"}`}>{p.is_approved ? "Approved" : "Pending"}</span>
                  </td>
                  <td>
                    <div style={{ display: "flex", gap: 8 }}>
                      <button
                        type="button"
                        onClick={() => handleAction(p.id, "toggle")}
                        className="flag flag-band"
                        style={{ border: "none", cursor: "pointer" }}
                      >
                        {p.is_approved ? "Revoke" : "Approve"}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleAction(p.id, "delete")}
                        className="btn btn-danger"
                        style={{ minHeight: 36, padding: "0 10px" }}
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={5} className="t-muted" style={{ textAlign: "center", padding: 24 }}>
                  No partner submissions yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </>
  );
}
