import React, { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { apiDelete, apiGet, apiPost } from "../../api";
import { useAuth } from "../../context/AuthContext";

export default function ManageGuests() {
  const { showFlash } = useAuth();
  const [sections, setSections] = useState([]);
  const [title, setTitle] = useState("");
  const [subtitle, setSubtitle] = useState("");
  const [sortOrder, setSortOrder] = useState(0);
  const [isActive, setIsActive] = useState(true);

  const load = useCallback(() => {
    apiGet("/api/manage/guests/")
      .then((res) => setSections(res.sections || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleAddSection = async (e) => {
    e.preventDefault();
    try {
      const res = await apiPost("/api/manage/guests/sections/", {
        title,
        subtitle,
        sort_order: sortOrder,
        is_active: isActive,
      });
      showFlash(res.message || "Section added.", "ok");
      setTitle("");
      setSubtitle("");
      setSortOrder(0);
      load();
    } catch (err) {
      showFlash(err.message || "Add section failed.", "error");
    }
  };

  const handleDeleteSection = async (secId) => {
    try {
      await apiDelete(`/api/manage/guests/sections/${secId}/`);
      showFlash("Guest section deleted.", "ok");
      load();
    } catch (err) {
      showFlash(err.message || "Delete failed.", "error");
    }
  };

  const handleToggleGuest = async (guestId) => {
    try {
      await apiPost(`/api/manage/guests/items/${guestId}/toggle/`, {});
      load();
    } catch (err) {
      showFlash(err.message || "Toggle failed.", "error");
    }
  };

  const handleDeleteGuest = async (guestId) => {
    try {
      await apiDelete(`/api/manage/guests/items/${guestId}/`);
      showFlash("Guest deleted.", "ok");
      load();
    } catch (err) {
      showFlash(err.message || "Delete failed.", "error");
    }
  };

  return (
    <>
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "flex-end", gap: 16, marginBottom: 24 }}>
        <h1 className="t-band">Guests &amp; Jury</h1>
        <Link to="/fest-manage/guests/new/" className="btn btn-primary">
          Add Guest &rarr;
        </Link>
      </div>

      <form onSubmit={handleAddSection} className="poster-card poster-card--heavy" style={{ marginBottom: 28 }}>
        <h2 className="t-row">Create Section</h2>
        <div className="form-grid" style={{ gridTemplateColumns: "repeat(auto-fit,minmax(170px,1fr))", gap: 10 }}>
          <input type="text" className="input" required placeholder="Section Title" value={title} onChange={(e) => setTitle(e.target.value)} />
          <input type="text" className="input" placeholder="Subtitle" value={subtitle} onChange={(e) => setSubtitle(e.target.value)} />
          <input type="number" className="input" placeholder="Order" value={sortOrder} onChange={(e) => setSortOrder(e.target.value)} />
          <label className="check-row">
            <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} /> Active
          </label>
          <button type="submit" className="btn btn-hoarding">
            Add Section
          </button>
        </div>
      </form>

      <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
        {sections.map((gs) => (
          <div key={gs.id} className="poster-card poster-card--heavy">
            <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 12, paddingBottom: 12, borderBottom: "2px solid var(--hoarding)" }}>
              <div>
                <h2 className="t-row">{gs.title}</h2>
                {gs.subtitle && <span className="field-hint">{gs.subtitle}</span>}
              </div>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <Link to={`/fest-manage/guests/new/?section=${gs.id}`} className="flag flag-red">
                  + Guest
                </Link>
                <Link to={`/fest-manage/guests/section/${gs.id}/edit/`} className="flag flag-band">
                  Edit
                </Link>
                <button
                  type="button"
                  onClick={() => handleDeleteSection(gs.id)}
                  className="btn btn-danger"
                  style={{ minHeight: 30, padding: "0 10px" }}
                >
                  Delete
                </button>
              </div>
            </div>

            {gs.guests && gs.guests.length > 0 ? (
              gs.guests.map((g) => (
                <div key={g.id} style={{ padding: "12px 0", borderBottom: "1px solid var(--concrete)", display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                    {g.photo && (
                      <img src={g.photo} alt={g.name} className="bw-photo" style={{ width: 44, height: 44, objectFit: "cover", border: "1px solid var(--hoarding)" }} />
                    )}
                    <div>
                      <strong>{g.name}</strong>
                      <div className="field-hint">{g.role}</div>
                    </div>
                  </div>
                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                    <button
                      type="button"
                      onClick={() => handleToggleGuest(g.id)}
                      className={`flag ${g.is_active ? "flag-ok" : "flag-black"}`}
                      style={{ border: "none", cursor: "pointer" }}
                    >
                      {g.is_active ? "Active" : "Hidden"}
                    </button>
                    <Link to={`/fest-manage/guests/${g.id}/edit/`} className="flag flag-band">
                      Edit
                    </Link>
                    <button
                      type="button"
                      onClick={() => handleDeleteGuest(g.id)}
                      className="btn btn-danger"
                      style={{ minHeight: 30, padding: "0 10px" }}
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))
            ) : (
              <p className="t-body t-muted">No guests in this section.</p>
            )}
          </div>
        ))}
      </div>
    </>
  );
}
