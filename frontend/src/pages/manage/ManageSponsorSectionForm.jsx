import React, { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { apiGet, apiPost } from "../../api";
import { useAuth } from "../../context/AuthContext";

export default function ManageSponsorSectionForm() {
  const { secId } = useParams();
  const navigate = useNavigate();
  const { showFlash } = useAuth();

  const [title, setTitle] = useState("");
  const [sortOrder, setSortOrder] = useState(0);
  const [isActive, setIsActive] = useState(true);
  const [loading, setLoading] = useState(Boolean(secId));

  useEffect(() => {
    if (!secId) return;
    apiGet(`/api/manage/sponsors/sections/${secId}/`)
      .then((res) => {
        const s = res.section || {};
        setTitle(s.title || "");
        setSortOrder(s.sort_order || 0);
        setIsActive(Boolean(s.is_active ?? 1));
      })
      .finally(() => setLoading(false));
  }, [secId]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const url = secId ? `/api/manage/sponsors/sections/${secId}/` : "/api/manage/sponsors/sections/";
      const res = await apiPost(url, { title, sort_order: sortOrder, is_active: isActive });
      showFlash(res.message || "Section saved.", "ok");
      navigate("/fest-manage/sponsors/");
    } catch (err) {
      showFlash(err.message || "Save failed.", "error");
    }
  };

  if (loading) return <p className="t-label">Loading section...</p>;

  return (
    <>
      <div className="t-label t-muted" style={{ marginBottom: 6 }}>
        <Link to="/fest-manage/sponsors/">Sponsors</Link> / Section
      </div>
      <h1 className="t-band" style={{ marginBottom: 20 }}>
        {secId ? "Edit Section" : "New Sponsor Section"}
      </h1>

      <form onSubmit={handleSubmit} className="poster-card poster-card--heavy" style={{ maxWidth: 560 }}>
        <div className="field">
          <label className="field-label" htmlFor="title">
            Title *
          </label>
          <input type="text" id="title" className="input" required value={title} onChange={(e) => setTitle(e.target.value)} />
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
          <Link to="/fest-manage/sponsors/" className="btn btn-outline">
            Cancel
          </Link>
        </div>
      </form>
    </>
  );
}
