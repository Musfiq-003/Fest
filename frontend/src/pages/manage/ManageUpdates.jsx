import React, { useCallback, useEffect, useState } from "react";
import { apiDelete, apiGet, apiPost } from "../../api";
import { useAuth } from "../../context/AuthContext";

export default function ManageUpdates() {
  const { showFlash } = useAuth();
  const [data, setData] = useState({ contests: [], announcements: [], slots: [] });

  const [annTitle, setAnnTitle] = useState("");
  const [annBody, setAnnBody] = useState("");
  const [annPriority, setAnnPriority] = useState("info");
  const [annPublished, setAnnPublished] = useState(true);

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

  const handlePublishNotice = async (e) => {
    e.preventDefault();
    try {
      const res = await apiPost("/api/manage/updates/", {
        form_type: "announcement",
        title: annTitle,
        body: annBody,
        priority: annPriority,
        is_published: annPublished,
      });
      showFlash(res.message || "Announcement published.", "ok");
      setAnnTitle("");
      setAnnBody("");
      load();
    } catch (err) {
      showFlash(err.message || "Failed.", "error");
    }
  };

  const handleAddSlot = async (e) => {
    e.preventDefault();
    try {
      const res = await apiPost("/api/manage/updates/", {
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
      });
      showFlash(res.message || "Schedule slot added.", "ok");
      setSchStart("");
      setSchEnd("");
      setSchTitle("");
      setSchLocation("");
      setSchLead("");
      load();
    } catch (err) {
      showFlash(err.message || "Failed.", "error");
    }
  };

  const handleDeleteNotice = async (id) => {
    await apiDelete(`/api/manage/updates/announcements/${id}/`);
    load();
  };

  const handleDeleteSlot = async (id) => {
    await apiDelete(`/api/manage/updates/schedules/${id}/`);
    load();
  };

  return (
    <>
      <h1 className="t-band" style={{ marginBottom: 24 }}>
        Schedule &amp; Notices
      </h1>

      <div className="grid-2" style={{ alignItems: "start", marginBottom: 36 }}>
        <form onSubmit={handlePublishNotice} className="poster-card poster-card--heavy">
          <h2 className="t-row">Publish Notice</h2>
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
          <button type="submit" className="btn btn-primary" style={{ alignSelf: "flex-start" }}>
            Publish Notice &rarr;
          </button>
        </form>

        <form onSubmit={handleAddSlot} className="poster-card poster-card--heavy">
          <h2 className="t-row">Add Schedule Slot</h2>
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
          <button type="submit" className="btn btn-primary" style={{ alignSelf: "flex-start" }}>
            Add Slot &rarr;
          </button>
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
                  <span className="flag flag-black">{a.priority}</span>
                  <strong style={{ display: "block", marginTop: 6 }}>{a.title}</strong>
                  <p className="t-body t-muted" style={{ fontSize: 14 }}>
                    {a.body}
                  </p>
                </div>
                <button type="button" onClick={() => handleDeleteNotice(a.id)} className="btn btn-danger" style={{ minHeight: 36, padding: "0 10px" }}>
                  Delete
                </button>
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
                  <span className="t-label t-red">
                    {s.day === "day_1" ? "Day 1" : "Day 2"} · {s.start_time}
                    {s.end_time ? ` – ${s.end_time}` : ""}
                  </span>
                  <strong style={{ display: "block", marginTop: 4 }}>{s.title}</strong>
                  <span className="field-hint">
                    {s.location} {s.contest_title ? `· ${s.contest_title}` : ""}
                  </span>
                </div>
                <button type="button" onClick={() => handleDeleteSlot(s.id)} className="btn btn-danger" style={{ minHeight: 36, padding: "0 10px" }}>
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
