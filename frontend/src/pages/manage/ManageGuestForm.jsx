import React, { useEffect, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { apiGet, apiPost } from "../../api";
import { useAuth } from "../../context/AuthContext";

export default function ManageGuestForm() {
  const { guestId } = useParams();
  const [searchParams] = useSearchParams();
  const secParam = searchParams.get("section") || "";
  const navigate = useNavigate();
  const { showFlash } = useAuth();

  const [sections, setSections] = useState([]);
  const [sectionId, setSectionId] = useState("");
  const [name, setName] = useState("");
  const [role, setRole] = useState("");
  const [sortOrder, setSortOrder] = useState(0);
  const [bio, setBio] = useState("");
  const [photoFile, setPhotoFile] = useState(null);
  const [links, setLinks] = useState([{ label: "", url: "" }]);
  const [isActive, setIsActive] = useState(true);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const qs = !guestId && secParam ? `?section=${encodeURIComponent(secParam)}` : "";
    const url = guestId ? `/api/manage/guests/items/${guestId}/` : `/api/manage/guests/items/${qs}`;
    apiGet(url)
      .then((res) => {
        setSections(res.sections || []);
        const g = res.guest || {};
        setSectionId(String(g.section_id || res.sections?.[0]?.id || ""));
        setName(g.name || "");
        setRole(g.role || "");
        setSortOrder(g.sort_order || 0);
        setBio(g.bio || "");
        setLinks(g.links?.length ? g.links : [{ label: "", url: "" }]);
        setIsActive(Boolean(g.is_active ?? 1));
      })
      .finally(() => setLoading(false));
  }, [guestId, secParam]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const fd = new FormData();
    fd.append("section_id", sectionId);
    fd.append("name", name);
    fd.append("role", role);
    fd.append("sort_order", String(sortOrder));
    fd.append("bio", bio);
    fd.append("is_active", isActive ? "1" : "0");
    fd.append("links", JSON.stringify(links.filter((l) => l.label.trim() && l.url.trim())));
    if (photoFile) fd.append("photo", photoFile);

    try {
      const url = guestId ? `/api/manage/guests/items/${guestId}/` : "/api/manage/guests/items/";
      const res = await apiPost(url, fd, true);
      showFlash(res.message || "Guest saved.", "ok");
      navigate("/fest-manage/guests/");
    } catch (err) {
      showFlash(err.message || "Save failed.", "error");
    }
  };

  if (loading) return <p className="t-label">Loading guest form...</p>;

  return (
    <>
      <div className="t-label t-muted" style={{ marginBottom: 6 }}>
        <Link to="/fest-manage/guests/">Guests</Link> / {guestId ? "Edit" : "New"}
      </div>
      <h1 className="t-band" style={{ marginBottom: 20 }}>
        {guestId ? "Edit Guest" : "Add Guest"}
      </h1>

      <form onSubmit={handleSubmit} className="poster-card poster-card--heavy" style={{ maxWidth: 680 }}>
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
            <label className="field-label" htmlFor="role">
              Role
            </label>
            <input type="text" id="role" className="input" value={role} onChange={(e) => setRole(e.target.value)} />
          </div>
          <div className="field">
            <label className="field-label" htmlFor="order">
              Order
            </label>
            <input type="number" id="order" className="input" value={sortOrder} onChange={(e) => setSortOrder(e.target.value)} />
          </div>
        </div>
        <div className="field">
          <label className="field-label" htmlFor="bio">
            Biography
          </label>
          <textarea id="bio" className="textarea" style={{ minHeight: 140 }} value={bio} onChange={(e) => setBio(e.target.value)} />
        </div>
        <div className="field">
          <label className="field-label" htmlFor="photo">
            Photo
          </label>
          <input type="file" id="photo" className="input" accept="image/*" style={{ paddingTop: 10 }} onChange={(e) => setPhotoFile(e.target.files?.[0] || null)} />
        </div>
        <div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
            <span className="field-label">Links</span>
            <button
              type="button"
              onClick={() => setLinks((prev) => [...prev, { label: "", url: "" }])}
              className="btn btn-outline"
              style={{ minHeight: 36, padding: "0 12px" }}
            >
              + Link
            </button>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {links.map((lk, idx) => (
              <div key={idx} className="form-grid form-grid--2" style={{ gap: 8 }}>
                <input
                  type="text"
                  className="input"
                  value={lk.label}
                  placeholder="Label"
                  onChange={(e) => setLinks((prev) => prev.map((it, i) => (i === idx ? { ...it, label: e.target.value } : it)))}
                />
                <input
                  type="url"
                  className="input"
                  value={lk.url}
                  placeholder="https://..."
                  onChange={(e) => setLinks((prev) => prev.map((it, i) => (i === idx ? { ...it, url: e.target.value } : it)))}
                />
              </div>
            ))}
          </div>
        </div>
        <label className="check-row">
          <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} /> Active
        </label>
        <div style={{ display: "flex", gap: 12 }}>
          <button type="submit" className="btn btn-primary">
            Save Guest
          </button>
          <Link to="/fest-manage/guests/" className="btn btn-outline">
            Cancel
          </Link>
        </div>
      </form>
    </>
  );
}
