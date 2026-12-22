import React, { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { apiGet, apiPost } from "../../api";
import { useAuth } from "../../context/AuthContext";

export default function ManageGuestSectionForm() {
  const { secId } = useParams();
  const navigate = useNavigate();
  const { showFlash } = useAuth();

  const [title, setTitle] = useState("");
  const [subtitle, setSubtitle] = useState("");
  const [sortOrder, setSortOrder] = useState(0);
  const [isActive, setIsActive] = useState(true);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiGet(`/api/manage/guests/sections/${secId}/`)
      .then((res) => {
        const s = res.section || {};
        setTitle(s.title || "");
        setSubtitle(s.subtitle || "");
        setSortOrder(s.sort_order || 0);
        setIsActive(Boolean(s.is_active ?? 1));
      })
      .finally(() => setLoading(false));
  }, [secId]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const res = await apiPost(`/api/manage/guests/sections/${secId}/`, {
        title,
        subtitle,
        sort_order: sortOrder,
        is_active: isActive,
      });
      showFlash(res.message || "Section updated.", "ok");
      navigate("/fest-manage/guests/");
    } catch (err) {
      showFlash(err.message || "Save failed.", "error");
    }
  };

  if (loading) return <p className="t-label">Loading guest section...</p>;

  return (
    <>
      <div className="t-label t-muted" style={{ marginBottom: 6 }}>
        <Link to="/fest-manage/guests/">Guests</Link> / Edit Section
      </div>
      <h1 className="t-band" style={{ marginBottom: 20 }}>
        Edit Guest Section
      </h1>

      <form onSubmit={handleSubmit} className="poster-card poster-card--heavy" style={{ maxWidth: 560 }}>
        <div className="field">
          <label className="field-label" htmlFor="title">
            Title *
          </label>
          <input type="text" id="title" className="input" required value={title} onChange={(e) => setTitle(e.target.value)} />
        </div>
        <div className="field">
          <label className="field-label" htmlFor="subtitle">
            Subtitle
          </label>
          <input type="text" id="subtitle" className="input" value={subtitle} onChange={(e) => setSubtitle(e.target.value)} />
        </div>
        <div className="field">
          <label className="field-label" htmlFor="order">
            Order
          </label>
          <input type="number" id="order" className="input" value={sortOrder} onChange={(e) => setSortOrder(e.target.value)} />
        </div>
        <label className="check-row">
          <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} /> Active
        </label>
        <div style={{ display: "flex", gap: 12 }}>
          <button type="submit" className="btn btn-primary">
            Save
          </button>
          <Link to="/fest-manage/guests/" className="btn btn-outline">
            Cancel
          </Link>
        </div>
      </form>
    </>
  );
}
