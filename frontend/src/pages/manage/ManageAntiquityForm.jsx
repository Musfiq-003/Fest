import React, { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { apiGet, apiPost } from "../../api";
import { useAuth } from "../../context/AuthContext";

export default function ManageAntiquityForm() {
  const { antId } = useParams();
  const isNew = !antId;
  const navigate = useNavigate();
  const { showFlash } = useAuth();

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [sortOrder, setSortOrder] = useState(0);
  const [images, setImages] = useState([]);
  const [newFiles, setNewFiles] = useState([]);
  const [loading, setLoading] = useState(!isNew);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (isNew) return;
    apiGet(`/api/manage/antiquities/${antId}/`)
      .then((res) => {
        const a = res.antiquity || {};
        setTitle(a.title || "");
        setDescription(a.description || "");
        setSortOrder(a.sort_order || 0);
        setImages(Array.isArray(a.images) ? a.images : []);
      })
      .catch((err) => showFlash(err.message || "Failed to load entry.", "error"))
      .finally(() => setLoading(false));
  }, [isNew, antId, showFlash]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const fd = new FormData();
      fd.append("title", title);
      fd.append("description", description);
      fd.append("sort_order", String(sortOrder || 0));
      fd.append("images", JSON.stringify(images.map((u) => u.trim()).filter(Boolean)));
      for (const file of newFiles) {
        fd.append("new_images", file);
      }
      const endpoint = isNew ? "/api/manage/antiquities/" : `/api/manage/antiquities/${antId}/`;
      const res = await apiPost(endpoint, fd, true);
      showFlash(res.message || "Archive entry saved.", "ok");
      navigate("/fest-manage/antiquities/");
    } catch (err) {
      showFlash(err.message || "Save failed.", "error");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <p className="t-label">Loading archive entry...</p>;
  }

  return (
    <>
      <div className="t-label t-muted" style={{ marginBottom: 6 }}>
        <Link to="/fest-manage/antiquities/">Antiquity Archive</Link> / {isNew ? "New" : title}
      </div>
      <h1 className="t-band" style={{ marginBottom: 20 }}>
        {isNew ? "Add Archive Entry" : `Edit ${title}`}
      </h1>

      <form onSubmit={handleSubmit} className="poster-card poster-card--heavy" style={{ gap: 20 }}>
        <div className="form-grid form-grid--2">
          <div className="field">
            <label className="field-label" htmlFor="antTitle">
              Event Title *
            </label>
            <input
              type="text"
              id="antTitle"
              className="input"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Fall Fest 2024"
            />
          </div>
          <div className="field">
            <label className="field-label" htmlFor="antOrder">
              Sort Order
            </label>
            <input
              type="number"
              id="antOrder"
              className="input"
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value)}
            />
          </div>
        </div>

        <div className="field">
          <label className="field-label" htmlFor="antDesc">
            Description
          </label>
          <textarea
            id="antDesc"
            className="textarea"
            style={{ minHeight: 130 }}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>

        <div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
            <h2 className="t-row" style={{ fontSize: 18 }}>
              Existing Photo URLs ({images.length})
            </h2>
            <button
              type="button"
              className="btn btn-outline"
              style={{ minHeight: 36, padding: "0 12px" }}
              onClick={() => setImages((prev) => [...prev, ""])}
            >
              + Add Photo URL
            </button>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {images.map((url, idx) => (
              <div key={idx} style={{ display: "flex", gap: 10, alignItems: "center" }}>
                {url && <img src={url} alt="" style={{ width: 52, height: 36, objectFit: "cover", border: "1px solid var(--concrete)" }} />}
                <input
                  type="text"
                  className="input"
                  style={{ flex: 1 }}
                  value={url}
                  placeholder="/static/images/... or https://..."
                  onChange={(e) => setImages((prev) => prev.map((it, i) => (i === idx ? e.target.value : it)))}
                />
                <button
                  type="button"
                  className="btn btn-danger"
                  style={{ minHeight: 36, padding: "0 10px" }}
                  onClick={() => setImages((prev) => prev.filter((_, i) => i !== idx))}
                >
                  Remove
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="field">
          <label className="field-label" htmlFor="antFiles">
            Upload Additional Photos
          </label>
          <input
            type="file"
            id="antFiles"
            className="input"
            multiple
            accept="image/*"
            onChange={(e) => setNewFiles(Array.from(e.target.files || []))}
          />
          {newFiles.length > 0 && <span className="field-hint">{newFiles.length} new file(s) selected for upload.</span>}
        </div>

        <div style={{ display: "flex", gap: 12 }}>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? "Saving..." : "Save Archive Entry →"}
          </button>
          <Link to="/fest-manage/antiquities/" className="btn btn-outline">
            Cancel
          </Link>
        </div>
      </form>
    </>
  );
}
