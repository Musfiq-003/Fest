import React, { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { apiGet, apiPost } from "../../api";
import { useAuth } from "../../context/AuthContext";

export default function ManageSupportInfoForm() {
  const { siId } = useParams();
  const navigate = useNavigate();
  const { showFlash } = useAuth();

  const [contests, setContests] = useState([]);
  const [selectedCids, setSelectedCids] = useState([]);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadUrl = siId ? `/api/manage/support-infos/${siId}/` : "/api/manage/support-infos/0/";
    apiGet(loadUrl)
      .then((res) => {
        setContests(res.contests || []);
        if (siId && res.si) {
          setName(res.si.name || "");
          setPhone(res.si.phone || "");
          setEmail(res.si.email || "");
          setIsActive(Boolean(res.si.is_active ?? 1));
          setSelectedCids(res.selected_cids || []);
        }
      })
      .finally(() => setLoading(false));
  }, [siId]);

  const toggleContest = (cid) => {
    setSelectedCids((prev) => (prev.includes(cid) ? prev.filter((x) => x !== cid) : [...prev, cid]));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const url = siId ? `/api/manage/support-infos/${siId}/` : "/api/manage/support-infos/";
      const res = await apiPost(url, {
        name,
        phone,
        email,
        is_active: isActive,
        contests: selectedCids,
      });
      showFlash(res.message || "Support contact saved.", "ok");
      navigate("/fest-manage/support-infos/");
    } catch (err) {
      showFlash(err.message || "Save failed.", "error");
    }
  };

  if (loading) return <p className="t-label">Loading support contact form...</p>;

  return (
    <>
      <div className="t-label t-muted" style={{ marginBottom: 6 }}>
        <Link to="/fest-manage/support-infos/">Support Info</Link> / {siId ? "Edit" : "New"}
      </div>
      <h1 className="t-band" style={{ marginBottom: 20 }}>
        {siId ? "Edit Coordinator" : "Add Coordinator"}
      </h1>

      <form onSubmit={handleSubmit} className="poster-card poster-card--heavy" style={{ maxWidth: 640 }}>
        <div className="field">
          <label className="field-label" htmlFor="name">
            Name *
          </label>
          <input type="text" id="name" className="input" required value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <div className="form-grid form-grid--2">
          <div className="field">
            <label className="field-label" htmlFor="phone">
              Phone
            </label>
            <input type="tel" id="phone" className="input" value={phone} onChange={(e) => setPhone(e.target.value)} />
          </div>
          <div className="field">
            <label className="field-label" htmlFor="email">
              Email
            </label>
            <input type="email" id="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
        </div>
        <div className="field">
          <span className="field-label">Assigned Segments</span>
          <div className="grid-2" style={{ gap: 4 }}>
            {contests.map((c) => (
              <label key={c.id} className="check-row" style={{ minHeight: 36 }}>
                <input type="checkbox" checked={selectedCids.includes(c.id)} onChange={() => toggleContest(c.id)} />
                <span>{c.title}</span>
              </label>
            ))}
          </div>
        </div>
        <label className="check-row">
          <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} /> Active
        </label>
        <div style={{ display: "flex", gap: 12 }}>
          <button type="submit" className="btn btn-primary">
            Save
          </button>
          <Link to="/fest-manage/support-infos/" className="btn btn-outline">
            Cancel
          </Link>
        </div>
      </form>
    </>
  );
}
