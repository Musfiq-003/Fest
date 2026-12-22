import React, { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { apiGet, apiPost } from "../../api";
import { useAuth } from "../../context/AuthContext";

export default function ManageContestEdit({ isNew = false }) {
  const { contestId } = useParams();
  const navigate = useNavigate();
  const { showFlash } = useAuth();

  const [categories, setCategories] = useState({});
  const [form, setForm] = useState({
    title: "",
    badge_label: "",
    category: "hackathon",
    venue: "",
    event_date: "",
    team_size_min: 1,
    team_size_max: 1,
    registration_fee: 0,
    fee_display: "",
    prize_pool: 0,
    max_slots: "",
    registration_deadline: "",
    sort_order: 0,
    rules_book_url: "",
    tagline: "",
    eligibility: "Open to all university & college students",
    description: "",
    is_registration_open: true,
    is_tshirt: true,
    fixed_university: false,
    is_hackathon: false,
    skip_payment: false,
    is_featured: true,
    is_active: true,
  });
  const [prizes, setPrizes] = useState([{ prize_name: "", prize_amount: "" }]);
  const [rules, setRules] = useState([{ rule_title: "", rule_description: "" }]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (isNew) {
      apiGet("/api/manage/contests/")
        .then((res) => setCategories(res.categories || {}))
        .finally(() => setLoading(false));
      return;
    }
    apiGet(`/api/manage/contests/${contestId}/`)
      .then((res) => {
        const c = res.contest;
        setCategories(res.categories || {});
        setForm({
          title: c.title || "",
          badge_label: c.badge_label || "",
          category: c.category || "hackathon",
          venue: c.venue || "",
          event_date: c.event_date || "",
          team_size_min: c.team_size_min || 1,
          team_size_max: c.team_size_max || 1,
          registration_fee: c.registration_fee || 0,
          fee_display: c.fee_display || "",
          prize_pool: c.prize_pool || 0,
          max_slots: c.max_slots ?? "",
          registration_deadline: c.deadline_local || "",
          sort_order: c.sort_order || 0,
          rules_book_url: c.rules_book_url || "",
          tagline: c.tagline || "",
          eligibility: c.eligibility || "",
          description: c.description || "",
          is_registration_open: Boolean(c.is_registration_open),
          is_tshirt: Boolean(c.is_tshirt),
          fixed_university: Boolean(c.fixed_university),
          is_hackathon: Boolean(c.is_hackathon),
          skip_payment: Boolean(c.skip_payment),
          is_featured: Boolean(c.is_featured),
          is_active: Boolean(c.is_active),
        });
        setPrizes(res.prizes?.length ? res.prizes : [{ prize_name: "", prize_amount: "" }]);
        setRules(res.rules?.length ? res.rules : [{ rule_title: "", rule_description: "" }]);
      })
      .finally(() => setLoading(false));
  }, [isNew, contestId]);

  const setField = (k, v) => setForm((prev) => ({ ...prev, [k]: v }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const endpoint = isNew ? "/api/manage/contests/" : `/api/manage/contests/${contestId}/`;
      const res = await apiPost(endpoint, { ...form, prizes, rules });
      showFlash(res.message || "Segment saved.", "ok");
      navigate("/fest-manage/contests/");
    } catch (err) {
      showFlash(err.message || "Failed to save segment.", "error");
    }
  };

  if (loading) {
    return <p className="t-label">Loading segment editor...</p>;
  }

  return (
    <>
      <div className="t-label t-muted" style={{ marginBottom: 6 }}>
        <Link to="/fest-manage/contests/">Segments</Link> / {isNew ? "New" : form.title}
      </div>
      <h1 className="t-band" style={{ marginBottom: 20 }}>
        {isNew ? "Create Segment" : `Edit ${form.title}`}
      </h1>

      <form onSubmit={handleSubmit} className="poster-card poster-card--heavy" style={{ gap: 20 }}>
        <div className="form-grid form-grid--2">
          <div className="field">
            <label className="field-label" htmlFor="title">
              Title *
            </label>
            <input type="text" id="title" className="input" required value={form.title} onChange={(e) => setField("title", e.target.value)} />
          </div>
          {isNew && (
            <div className="field">
              <label className="field-label" htmlFor="category">
                Category
              </label>
              <select id="category" className="select" value={form.category} onChange={(e) => setField("category", e.target.value)}>
                {Object.entries(categories).map(([k, lbl]) => (
                  <option key={k} value={k}>
                    {lbl}
                  </option>
                ))}
              </select>
            </div>
          )}
          <div className="field">
            <label className="field-label" htmlFor="venue">
              Venue
            </label>
            <input type="text" id="venue" className="input" value={form.venue} onChange={(e) => setField("venue", e.target.value)} />
          </div>
          <div className="field">
            <label className="field-label" htmlFor="event_date">
              Event Date
            </label>
            <input type="text" id="event_date" className="input" value={form.event_date} onChange={(e) => setField("event_date", e.target.value)} />
          </div>
          <div className="field">
            <label className="field-label" htmlFor="team_size_min">
              Min Team
            </label>
            <input type="number" id="team_size_min" className="input" min={1} value={form.team_size_min} onChange={(e) => setField("team_size_min", e.target.value)} />
          </div>
          <div className="field">
            <label className="field-label" htmlFor="team_size_max">
              Max Team
            </label>
            <input type="number" id="team_size_max" className="input" min={1} value={form.team_size_max} onChange={(e) => setField("team_size_max", e.target.value)} />
          </div>
          <div className="field">
            <label className="field-label" htmlFor="registration_fee">
              Fee (BDT)
            </label>
            <input type="number" id="registration_fee" className="input" min={0} value={form.registration_fee} onChange={(e) => setField("registration_fee", e.target.value)} />
          </div>
          <div className="field">
            <label className="field-label" htmlFor="prize_pool">
              Prize Pool (BDT)
            </label>
            <input type="number" id="prize_pool" className="input" min={0} value={form.prize_pool} onChange={(e) => setField("prize_pool", e.target.value)} />
          </div>
          <div className="field">
            <label className="field-label" htmlFor="max_slots">
              Max Slots
            </label>
            <input type="number" id="max_slots" className="input" min={1} value={form.max_slots} onChange={(e) => setField("max_slots", e.target.value)} />
          </div>
          <div className="field">
            <label className="field-label" htmlFor="registration_deadline">
              Deadline
            </label>
            <input type="datetime-local" id="registration_deadline" className="input" value={form.registration_deadline} onChange={(e) => setField("registration_deadline", e.target.value)} />
          </div>
          <div className="field">
            <label className="field-label" htmlFor="order">
              Order
            </label>
            <input type="number" id="order" className="input" value={form.sort_order} onChange={(e) => setField("sort_order", e.target.value)} />
          </div>
          <div className="field">
            <label className="field-label" htmlFor="rules_book_url">
              Rules Book URL
            </label>
            <input type="url" id="rules_book_url" className="input" value={form.rules_book_url} onChange={(e) => setField("rules_book_url", e.target.value)} />
          </div>
        </div>

        <div className="field">
          <label className="field-label" htmlFor="badge_label">
            Short Footer Label
          </label>
          <input type="text" id="badge_label" className="input" placeholder="e.g. LFR, CP Contest" value={form.badge_label} onChange={(e) => setField("badge_label", e.target.value)} />
        </div>
        <div className="field">
          <label className="field-label" htmlFor="fee_display">
            Custom Fee Display Text (optional)
          </label>
          <input type="text" id="fee_display" className="input" placeholder="e.g. Initial: Free · Onsite: ৳1500" value={form.fee_display} onChange={(e) => setField("fee_display", e.target.value)} />
        </div>
        <div className="field">
          <label className="field-label" htmlFor="tagline">
            Tagline
          </label>
          <input type="text" id="tagline" className="input" value={form.tagline} onChange={(e) => setField("tagline", e.target.value)} />
        </div>
        <div className="field">
          <label className="field-label" htmlFor="eligibility">
            Eligibility
          </label>
          <input type="text" id="eligibility" className="input" value={form.eligibility} onChange={(e) => setField("eligibility", e.target.value)} />
        </div>
        <div className="field">
          <label className="field-label" htmlFor="description">
            Description
          </label>
          <textarea id="description" className="textarea" style={{ minHeight: 150 }} value={form.description} onChange={(e) => setField("description", e.target.value)} />
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", gap: 18 }}>
          <label className="check-row">
            <input type="checkbox" checked={form.is_registration_open} onChange={(e) => setField("is_registration_open", e.target.checked)} /> Registration Open
          </label>
          <label className="check-row">
            <input type="checkbox" checked={form.is_tshirt} onChange={(e) => setField("is_tshirt", e.target.checked)} /> T-Shirt
          </label>
          <label className="check-row">
            <input type="checkbox" checked={form.fixed_university} onChange={(e) => setField("fixed_university", e.target.checked)} /> DIU Exclusive
          </label>
          <label className="check-row">
            <input type="checkbox" checked={form.is_hackathon} onChange={(e) => setField("is_hackathon", e.target.checked)} /> Hackathon Proposal Field
          </label>
          <label className="check-row">
            <input type="checkbox" checked={form.skip_payment} onChange={(e) => setField("skip_payment", e.target.checked)} /> Free Initial Stage (Skip Payment)
          </label>
          <label className="check-row">
            <input type="checkbox" checked={form.is_featured} onChange={(e) => setField("is_featured", e.target.checked)} /> Featured
          </label>
          <label className="check-row">
            <input type="checkbox" checked={form.is_active} onChange={(e) => setField("is_active", e.target.checked)} /> Active
          </label>
        </div>

        <div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
            <h2 className="t-row">Prizes</h2>
            <button
              type="button"
              onClick={() => setPrizes((p) => [...p, { prize_name: "", prize_amount: "" }])}
              className="btn btn-outline"
              style={{ minHeight: 38, padding: "0 12px" }}
            >
              + Add Prize
            </button>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {prizes.map((p, idx) => (
              <div key={idx} className="form-grid form-grid--2" style={{ gap: 8 }}>
                <input
                  type="text"
                  className="input"
                  value={p.prize_name}
                  placeholder="Rank"
                  onChange={(e) => setPrizes((prev) => prev.map((it, i) => (i === idx ? { ...it, prize_name: e.target.value } : it)))}
                />
                <input
                  type="text"
                  className="input"
                  value={p.prize_amount}
                  placeholder="Amount"
                  onChange={(e) => setPrizes((prev) => prev.map((it, i) => (i === idx ? { ...it, prize_amount: e.target.value } : it)))}
                />
              </div>
            ))}
          </div>
        </div>

        <div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
            <h2 className="t-row">Rules</h2>
            <button
              type="button"
              onClick={() => setRules((r) => [...r, { rule_title: "", rule_description: "" }])}
              className="btn btn-outline"
              style={{ minHeight: 38, padding: "0 12px" }}
            >
              + Add Rule
            </button>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {rules.map((r, idx) => (
              <div key={idx} className="form-grid form-grid--2" style={{ gap: 8 }}>
                <input
                  type="text"
                  className="input"
                  value={r.rule_title}
                  placeholder="Rule title"
                  onChange={(e) => setRules((prev) => prev.map((it, i) => (i === idx ? { ...it, rule_title: e.target.value } : it)))}
                />
                <input
                  type="text"
                  className="input"
                  value={r.rule_description}
                  placeholder="Rule description"
                  onChange={(e) => setRules((prev) => prev.map((it, i) => (i === idx ? { ...it, rule_description: e.target.value } : it)))}
                />
              </div>
            ))}
          </div>
        </div>

        <div style={{ display: "flex", gap: 12 }}>
          <button type="submit" className="btn btn-primary">
            Save Segment &rarr;
          </button>
          <Link to="/fest-manage/contests/" className="btn btn-outline">
            Cancel
          </Link>
        </div>
      </form>
    </>
  );
}
