import React, { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { apiGet, apiPost } from "../../api";
import { useAuth } from "../../context/AuthContext";

export default function ManageSponsorForm() {
  const { spId } = useParams();
  const navigate = useNavigate();
  const { showFlash } = useAuth();

  const [sections, setSections] = useState([]);
  const [sectionId, setSectionId] = useState("");
  const [name, setName] = useState("");
  const [website, setWebsite] = useState("");
  const [sortOrder, setSortOrder] = useState(0);
  const [description, setDescription] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [logoFile, setLogoFile] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const url = spId ? `/api/manage/sponsors/items/${spId}/` : "/api/manage/sponsors/items/";
    apiGet(url)
      .then((res) => {
        setSections(res.sections || []);
        const sp = res.sponsor || {};
        setSectionId(String(sp.section_id || res.sections?.[0]?.id || ""));
        setName(sp.name || "");
        setWebsite(sp.website || "");
        setSortOrder(sp.sort_order || 0);
        setDescription(sp.description || "");
        setIsActive(Boolean(sp.is_active ?? 1));
      })
      .finally(() => setLoading(false));
  }, [spId]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const fd = new FormData();
    fd.append("section_id", sectionId);
    fd.append("name", name);
    fd.append("website", website);
    fd.append("sort_order", String(sortOrder));
    fd.append("description", description);
    fd.append("is_active", isActive ? "1" : "0");
    if (logoFile) fd.append("logo", logoFile);

    try {
      const url = spId ? `/api/manage/sponsors/items/${spId}/` : "/api/manage/sponsors/items/";
      const res = await apiPost(url, fd, true);
      showFlash(res.message || "Sponsor saved.", "ok");
      navigate("/fest-manage/sponsors/");
    } catch (err) {
      showFlash(err.message || "Save failed.", "error");
    }
  };

  if (loading) return <p className="t-label">Loading sponsor form...</p>;

  return (
    <>
      <div className="t-label t-muted" style={{ marginBottom: 6 }}>
        <Link to="/fest-manage/sponsors/">Sponsors</Link> / {spId ? "Edit" : "New"}
      </div>
      <h1 className="t-band" style={{ marginBottom: 20 }}>
        {spId ? "Edit Sponsor" : "Add Sponsor"}
      </h1>

      <form onSubmit={handleSubmit} className="poster-card poster-card--heavy" style={{ maxWidth: 640 }}>
        <div className="form-grid form-grid--2">
          <div className="field">
            <label className="field-label" htmlFor="section_id">
              Section
            </label>
            <select id="section_id" className="select" value={sectionId} onChange={(e) => setSectionId(e.target.value)}>
              {sections.map((s) => (
                <option key={s.id} value={String(s.id)}>
                  {s.title}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label className="field-label" htmlFor="name">
              Name *
            </label>
            <input type="text" id="name" className="input" required value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div className="field">
            <label className="field-label" htmlFor="website">
              Website
            </label>
            <input type="url" id="website" className="input" value={website} onChange={(e) => setWebsite(e.target.value)} />
          </div>
          <div className="field">
            <label className="field-label" htmlFor="order">
              Order
            </label>
            <input type="number" id="order" className="input" value={sortOrder} onChange={(e) => setSortOrder(e.target.value)} />
          </div>
        </div>
        <div className="field">
          <label className="field-label" htmlFor="description">
            Description
          </label>
          <textarea id="description" className="textarea" value={description} onChange={(e) => setDescription(e.target.value)} />
        </div>
        <div className="field">
          <label className="field-label" htmlFor="logo">
            Logo
          </label>
          <input type="file" id="logo" className="input" accept="image/*" style={{ paddingTop: 10 }} onChange={(e) => setLogoFile(e.target.files?.[0] || null)} />
        </div>
        <label className="check-row">
          <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} /> Active
        </label>
        <div style={{ display: "flex", gap: 12 }}>
          <button type="submit" className="btn btn-primary">
            Save Sponsor
          </button>
          <Link to="/fest-manage/sponsors/" className="btn btn-outline">
            Cancel
          </Link>
        </div>
      </form>
    </>
  );
}
