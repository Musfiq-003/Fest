import React, { useCallback, useEffect, useState } from "react";
import { apiDelete, apiGet, apiPost } from "../../api";
import { useAuth } from "../../context/AuthContext";

export default function ManageUpdates() {
  const { showFlash } = useAuth();
  const [data, setData] = useState({ contests: [], announcements: [], slots: [] });

  const [editAnnId, setEditAnnId] = useState(null);
  const [annTitle, setAnnTitle] = useState("");
  const [annBody, setAnnBody] = useState("");
  const [annPriority, setAnnPriority] = useState("info");
  const [annPublished, setAnnPublished] = useState(true);

  const [editSchId, setEditSchId] = useState(null);
  const [schDay, setSchDay] = useState("day_1");
  const [schContest, setSchContest] = useState("");
  const [schStart, setSchStart] = useState("");
  const [schEnd, setSchEnd] = useState("");
  const [schTitle, setSchTitle] = useState("");
  const [schLocation, setSchLocation] = useState("");
  const [schLead, setSchLead] = useState("");
  const [schOrder, setSchOrder] = useState(0);
  const [schHighlight, setSchHighlight] = useState(false);

  const load = useCallback(() => {
    apiGet("/api/manage/updates/")
      .then((res) => setData(res))
      .catch(() => {});
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const resetAnnForm = () => {
    setEditAnnId(null);
    setAnnTitle("");
    setAnnBody("");
    setAnnPriority("info");
    setAnnPublished(true);
  };

  const resetSchForm = () => {
    setEditSchId(null);
    setSchDay("day_1");
    setSchContest("");
    setSchStart("");
    setSchEnd("");
    setSchTitle("");
    setSchLocation("");
    setSchLead("");
    setSchOrder(0);
    setSchHighlight(false);
  };

  const handlePublishNotice = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        form_type: "announcement",
        title: annTitle,
        body: annBody,
        priority: annPriority,
        is_published: annPublished,
      };
      const res = editAnnId
        ? await apiPost(`/api/manage/updates/announcements/${editAnnId}/`, payload)
        : await apiPost("/api/manage/updates/", payload);
      showFlash(res.message || (editAnnId ? "Announcement updated." : "Announcement published."), "ok");
      resetAnnForm();
      load();
    } catch (err) {
      showFlash(err.message || "Failed.", "error");
    }
  };

  const handleAddSlot = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        form_type: "schedule",
        day: schDay,
        contest_id: schContest,
        start_time: schStart,
        end_time: schEnd,
        title: schTitle,
        location: schLocation,
        speaker_or_lead: schLead,
        sort_order: schOrder,
        is_highlight: schHighlight,
      };
      const res = editSchId
        ? await apiPost(`/api/manage/updates/schedules/${editSchId}/`, payload)
        : await apiPost("/api/manage/updates/", payload);
      showFlash(res.message || (editSchId ? "Schedule slot updated." : "Schedule slot added."), "ok");
      resetSchForm();
      load();
    } catch (err) {
      showFlash(err.message || "Failed.", "error");
    }
  };

  const startEditNotice = (a) => {
    setEditAnnId(a.id);
    setAnnTitle(a.title || "");
    setAnnBody(a.body || "");
    setAnnPriority(a.priority || "info");
    setAnnPublished(Boolean(a.is_published));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const startEditSlot = (s) => {
    setEditSchId(s.id);
    setSchDay(s.day || "day_1");
    setSchContest(s.contest_id ? String(s.contest_id) : "");
    setSchStart(s.start_time || "");
    setSchEnd(s.end_time || "");
    setSchTitle(s.title || "");
    setSchLocation(s.location || "");
    setSchLead(s.speaker_or_lead || "");
    setSchOrder(s.sort_order || 0);
    setSchHighlight(Boolean(s.is_highlight));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleToggleNotice = async (id) => {
    await apiPost(`/api/manage/updates/announcements/${id}/`, { action: "toggle" });
    load();
  };

  const handleToggleSlot = async (id) => {
    await apiPost(`/api/manage/updates/schedules/${id}/`, { action: "toggle" });
    load();
  };

  const handleDeleteNotice = async (id) => {
    await apiDelete(`/api/manage/updates/announcements/${id}/`);
    if (editAnnId === id) resetAnnForm();
    load();
  };

  const handleDeleteSlot = async (id) => {
    await apiDelete(`/api/manage/updates/schedules/${id}/`);
    if (editSchId === id) resetSchForm();
    load();
  };

  return (
    <>
      <h1 className="t-band" style={{ marginBottom: 24 }}>
        Schedule &amp; Notices
      </h1>

      <div className="grid-2" style={{ alignItems: "start", marginBottom: 36 }}>
        <form onSubmit={handlePublishNotice} className="poster-card poster-card--heavy">
          <h2 className="t-row">{editAnnId ? "Edit Notice" : "Publish Notice"}</h2>
          <div className="field">
            <label className="field-label" htmlFor="ann-title">
              Title *
            </label>
            <input type="text" id="ann-title" className="input" required value={annTitle} onChange={(e) => setAnnTitle(e.target.value)} />
          </div>
          <div className="field">
            <label className="field-label" htmlFor="ann-body">
              Body *
            </label>
            <textarea id="ann-body" className="textarea" required value={annBody} onChange={(e) => setAnnBody(e.target.value)} />
          </div>
          <div className="form-grid form-grid--2">
            <div className="field">
              <label className="field-label" htmlFor="ann-priority">
                Priority
              </label>
              <select id="ann-priority" className="select" value={annPriority} onChange={(e) => setAnnPriority(e.target.value)}>
                <option value="info">Info</option>
                <option value="important">Important</option>
                <option value="urgent">Urgent</option>
              </select>
            </div>
            <label className="check-row" style={{ alignSelf: "end" }}>
              <input type="checkbox" checked={annPublished} onChange={(e) => setAnnPublished(e.target.checked)} /> Publish
            </label>
          </div>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <button type="submit" className="btn btn-primary">
              {editAnnId ? "Save Notice" : "Publish Notice"} &rarr;
            </button>
            {editAnnId && (
              <button type="button" className="btn btn-outline" onClick={resetAnnForm}>
                Cancel
              </button>
            )}
          </div>
        </form>

        <form onSubmit={handleAddSlot} className="poster-card poster-card--heavy">
          <h2 className="t-row">{editSchId ? "Edit Schedule Slot" : "Add Schedule Slot"}</h2>
          <div className="form-grid form-grid--2">
            <div className="field">
              <label className="field-label" htmlFor="sch-day">
                Day
              </label>
              <select id="sch-day" className="select" value={schDay} onChange={(e) => setSchDay(e.target.value)}>
                <option value="day_1">Day 1</option>
                <option value="day_2">Day 2</option>
              </select>
            </div>
            <div className="field">
              <label className="field-label" htmlFor="sch-contest">
                Segment
              </label>
              <select id="sch-contest" className="select" value={schContest} onChange={(e) => setSchContest(e.target.value)}>
                <option value="">General</option>
                {(data.contests || []).map((c) => (
                  <option key={c.id} value={String(c.id)}>
                    {c.title}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label className="field-label" htmlFor="sch-start_time">
                Start *
              </label>
              <input type="text" id="sch-start_time" className="input" required value={schStart} onChange={(e) => setSchStart(e.target.value)} placeholder="09:00 AM" />
            </div>
            <div className="field">
              <label className="field-label" htmlFor="sch-end_time">
                End
              </label>
              <input type="text" id="sch-end_time" className="input" value={schEnd} onChange={(e) => setSchEnd(e.target.value)} placeholder="10:00 AM" />
            </div>
          </div>
          <div className="field">
            <label className="field-label" htmlFor="sch-title">
              Title *
            </label>
            <input type="text" id="sch-title" className="input" required value={schTitle} onChange={(e) => setSchTitle(e.target.value)} />
          </div>
          <div className="form-grid form-grid--2">
            <input type="text" className="input" placeholder="Location" value={schLocation} onChange={(e) => setSchLocation(e.target.value)} />
            <input type="text" className="input" placeholder="Speaker / Lead" value={schLead} onChange={(e) => setSchLead(e.target.value)} />
          </div>
          <div className="form-grid form-grid--2">
            <input type="number" className="input" placeholder="Order" value={schOrder} onChange={(e) => setSchOrder(e.target.value)} />
            <label className="check-row">
              <input type="checkbox" checked={schHighlight} onChange={(e) => setSchHighlight(e.target.checked)} /> Highlight
            </label>
          </div>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <button type="submit" className="btn btn-primary">
              {editSchId ? "Save Slot" : "Add Slot"} &rarr;
            </button>
            {editSchId && (
              <button type="button" className="btn btn-outline" onClick={resetSchForm}>
                Cancel
              </button>
            )}
          </div>
        </form>
      </div>

      <div className="grid-2" style={{ alignItems: "start" }}>
        <div>
          <h2 className="t-row" style={{ marginBottom: 12 }}>
            Notices ({(data.announcements || []).length})
          </h2>
          {(data.announcements || []).map((a) => (
            <div key={a.id} className="poster-card" style={{ marginBottom: 12 }}>
              <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "flex-start" }}>
                <div>
                  <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                    <span className="flag flag-black">{a.priority}</span>
                    <button
                      type="button"
                      onClick={() => handleToggleNotice(a.id)}
                      className={`flag ${a.is_published ? "flag-ok" : "flag-yellow"}`}
                      style={{ border: "none", cursor: "pointer" }}
                    >
                      {a.is_published ? "Published" : "Draft"}
                    </button>
                  </div>
                  <strong style={{ display: "block", marginTop: 6 }}>{a.title}</strong>
                  <p className="t-body t-muted" style={{ fontSize: 14 }}>
                    {a.body}
                  </p>
                </div>
                <div style={{ display: "flex", gap: 6, flexShrink: 0 }}>
                  <button type="button" onClick={() => startEditNotice(a)} className="flag flag-band" style={{ border: "none", cursor: "pointer" }}>
                    Edit
                  </button>
                  <button type="button" onClick={() => handleDeleteNotice(a.id)} className="btn btn-danger" style={{ minHeight: 34, padding: "0 10px" }}>
                    Delete
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div>
          <h2 className="t-row" style={{ marginBottom: 12 }}>
            Schedule ({(data.slots || []).length})
          </h2>
          {(data.slots || []).map((s) => (
            <div key={s.id} className="poster-card" style={{ marginBottom: 12 }}>
              <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "flex-start" }}>
                <div>
                  <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                    <span className="t-label t-red">
                      {s.day === "day_1" ? "Day 1" : "Day 2"} · {s.start_time}
                      {s.end_time ? ` – ${s.end_time}` : ""}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleToggleSlot(s.id)}
                      className={`flag ${s.is_highlight ? "flag-yellow" : "flag-black"}`}
                      style={{ border: "none", cursor: "pointer" }}
                    >
                      {s.is_highlight ? "Highlight" : "Regular"}
                    </button>
                  </div>
                  <strong style={{ display: "block", marginTop: 4 }}>{s.title}</strong>
                  <span className="field-hint">
                    {s.location} {s.contest_title ? `· ${s.contest_title}` : ""}
                  </span>
                </div>
                <div style={{ display: "flex", gap: 6, flexShrink: 0 }}>
                  <button type="button" onClick={() => startEditSlot(s)} className="flag flag-band" style={{ border: "none", cursor: "pointer" }}>
                    Edit
                  </button>
                  <button type="button" onClick={() => handleDeleteSlot(s.id)} className="btn btn-danger" style={{ minHeight: 34, padding: "0 10px" }}>
                    Delete
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
