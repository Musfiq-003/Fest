import React, { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { apiGet, apiPost } from "../../api";
import { useAuth } from "../../context/AuthContext";

export default function ManagePaymentInfoForm() {
  const { piId } = useParams();
  const navigate = useNavigate();
  const { showFlash } = useAuth();

  const [contests, setContests] = useState([]);
  const [selectedCids, setSelectedCids] = useState([]);
  const [method, setMethod] = useState("");
  const [number, setNumber] = useState("");
  const [description, setDescription] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadUrl = piId ? `/api/manage/payment-infos/${piId}/` : "/api/manage/payment-infos/0/";
    apiGet(loadUrl)
      .then((res) => {
        setContests(res.contests || []);
        if (piId && res.pi) {
          setMethod(res.pi.method || "");
          setNumber(res.pi.number || "");
          setDescription(res.pi.description || "");
          setIsActive(Boolean(res.pi.is_active ?? 1));
          setSelectedCids(res.selected_cids || []);
        }
      })
      .finally(() => setLoading(false));
  }, [piId]);

  const toggleContest = (cid) => {
    setSelectedCids((prev) => (prev.includes(cid) ? prev.filter((x) => x !== cid) : [...prev, cid]));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const url = piId ? `/api/manage/payment-infos/${piId}/` : "/api/manage/payment-infos/";
      const res = await apiPost(url, {
        method,
        number,
        description,
        is_active: isActive,
        contests: selectedCids,
      });
      showFlash(res.message || "Payment info saved.", "ok");
      navigate("/fest-manage/payment-infos/");
    } catch (err) {
      showFlash(err.message || "Save failed.", "error");
    }
  };

  if (loading) return <p className="t-label">Loading payment form...</p>;

  return (
    <>
      <div className="t-label t-muted" style={{ marginBottom: 6 }}>
        <Link to="/fest-manage/payment-infos/">Payment Infos</Link> / {piId ? "Edit" : "New"}
      </div>
      <h1 className="t-band" style={{ marginBottom: 20 }}>
        {piId ? "Edit Payment Account" : "Add Payment Account"}
      </h1>

      <form onSubmit={handleSubmit} className="poster-card poster-card--heavy" style={{ maxWidth: 640 }}>
        <div className="form-grid form-grid--2">
          <div className="field">
            <label className="field-label" htmlFor="method">
              Method *
            </label>
            <input type="text" id="method" className="input" required value={method} onChange={(e) => setMethod(e.target.value)} />
          </div>
          <div className="field">
            <label className="field-label" htmlFor="number">
              Number *
            </label>
            <input type="text" id="number" className="input" required value={number} onChange={(e) => setNumber(e.target.value)} />
          </div>
        </div>
        <div className="field">
          <label className="field-label" htmlFor="description">
            Description
          </label>
          <input type="text" id="description" className="input" value={description} onChange={(e) => setDescription(e.target.value)} />
        </div>
        <div className="field">
          <span className="field-label">Linked Segments</span>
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
          <Link to="/fest-manage/payment-infos/" className="btn btn-outline">
            Cancel
          </Link>
        </div>
      </form>
    </>
  );
}
