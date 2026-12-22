import React, { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { apiDelete, apiGet, apiPost } from "../../api";
import { useAuth } from "../../context/AuthContext";

export default function ManageContestExam() {
  const { contestId } = useParams();
  const { showFlash } = useAuth();

  const [data, setData] = useState(null);
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");
  const [tabWarning, setTabWarning] = useState("");
  const [isPublished, setIsPublished] = useState(true);
  const [rulesBookUrl, setRulesBookUrl] = useState("");
  const [examRules, setExamRules] = useState([]);

  const [qText, setQText] = useState("");
  const [qImage, setQImage] = useState(null);
  const [optA, setOptA] = useState("");
  const [optB, setOptB] = useState("");
  const [optC, setOptC] = useState("");
  const [optD, setOptD] = useState("");
  const [correctOpt, setCorrectOpt] = useState("A");
  const [qMarks, setQMarks] = useState(1);

  const load = useCallback(() => {
    apiGet(`/api/manage/contests/${contestId}/manage/`)
      .then((res) => {
        setData(res);
        setStartTime(res.cfg?.start_time || "");
        setEndTime(res.cfg?.end_time || "");
        setTabWarning(res.cfg?.tab_switch_warning || "");
        setIsPublished(Boolean(res.cfg?.is_published));
        setRulesBookUrl(res.contest?.rules_book_url || "");
        setExamRules(res.exam_rules || []);
      })
      .catch(() => {});
  }, [contestId]);

  useEffect(() => {
    load();
  }, [load]);

  const postAction = async (payload, isFormData = false) => {
    try {
      const res = await apiPost(`/api/manage/contests/${contestId}/manage/`, payload, isFormData);
      showFlash(res.message || "Saved.", "ok");
      load();
      return true;
    } catch (err) {
      showFlash(err.message || "Failed.", "error");
      return false;
    }
  };

  const handleAddQuestion = async (e) => {
    e.preventDefault();
    const fd = new FormData();
    fd.append("form_type", "add_question");
    fd.append("question_text", qText);
    fd.append("option_a", optA);
    fd.append("option_b", optB);
    fd.append("option_c", optC);
    fd.append("option_d", optD);
    fd.append("correct_option", correctOpt);
    fd.append("marks", String(qMarks));
    fd.append("sort_order", String(data?.questions?.length || 0));
    if (qImage) fd.append("question_image", qImage);

    const ok = await postAction(fd, true);
    if (ok) {
      setQText("");
      setQImage(null);
      setOptA("");
      setOptB("");
      setOptC("");
      setOptD("");
      setCorrectOpt("A");
      setQMarks(1);
    }
  };

  const handleDeleteQuestion = async (qid) => {
    try {
      const res = await apiDelete(`/api/manage/contests/${contestId}/questions/${qid}/`);
      showFlash(res.message || "Question deleted.", "ok");
      load();
    } catch (err) {
      showFlash(err.message || "Delete failed.", "error");
    }
  };

  const handleUnlockAttempt = async (aid) => {
    try {
      const res = await apiPost(`/api/manage/contests/${contestId}/attempts/${aid}/unlock/`, {});
      showFlash(res.message || "Unlocked.", "ok");
      load();
    } catch (err) {
      showFlash(err.message || "Unlock failed.", "error");
    }
  };

  if (!data) {
    return <p className="t-label">Loading exam manager...</p>;
  }

  const { contest, cfg, questions = [], submissions = [], duration_mins: durationMins } = data;

  return (
    <>
      <div className="t-label t-muted" style={{ marginBottom: 6 }}>
        <Link to="/fest-manage/contests/">Segments</Link> / {contest.title}
      </div>
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "flex-end", gap: 16, marginBottom: 24 }}>
        <div>
          <h1 className="t-band">{contest.title} · Exam</h1>
          <p className="t-body t-muted">
            {questions.length} question(s) · {durationMins} mins · {submissions.length} team(s)
          </p>
        </div>
        <button
          type="button"
          onClick={() => postAction({ form_type: "toggle_publish_answers" })}
          className="btn btn-hoarding"
        >
          {cfg.answers_published ? "Hide Answers" : "Publish Answer Key"}
        </button>
      </div>

      <div className="grid-2" style={{ alignItems: "start", marginBottom: 28 }}>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            postAction({
              form_type: "config",
              start_time: startTime,
              end_time: endTime,
              tab_switch_warning: tabWarning,
              is_published: isPublished,
            });
          }}
          className="poster-card poster-card--heavy"
        >
          <h2 className="t-row">Exam Config</h2>
          <div className="form-grid form-grid--2">
            <div className="field">
              <label className="field-label" htmlFor="cfg-start_time">
                Start
              </label>
              <input type="datetime-local" id="cfg-start_time" className="input" value={startTime} onChange={(e) => setStartTime(e.target.value)} />
            </div>
            <div className="field">
              <label className="field-label" htmlFor="cfg-end_time">
                End
              </label>
              <input type="datetime-local" id="cfg-end_time" className="input" value={endTime} onChange={(e) => setEndTime(e.target.value)} />
            </div>
          </div>
          <div className="field">
            <label className="field-label" htmlFor="cfg-tab_switch_warning">
              Tab Switch Warning
            </label>
            <input type="text" id="cfg-tab_switch_warning" className="input" value={tabWarning} onChange={(e) => setTabWarning(e.target.value)} />
          </div>
          <label className="check-row">
            <input type="checkbox" checked={isPublished} onChange={(e) => setIsPublished(e.target.checked)} /> Publish Exam
          </label>
          <button type="submit" className="btn btn-primary" style={{ alignSelf: "flex-start" }}>
            Save Config
          </button>
        </form>

        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              postAction({ form_type: "save_rules_book", rules_book_url: rulesBookUrl });
            }}
            className="poster-card"
          >
            <h2 className="t-row">Rules Book Link</h2>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <input
                type="url"
                className="input"
                style={{ flex: 1 }}
                value={rulesBookUrl}
                onChange={(e) => setRulesBookUrl(e.target.value)}
                placeholder="https://..."
              />
              <button type="submit" className="btn btn-hoarding">
                Save
              </button>
            </div>
          </form>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              postAction({ form_type: "save_rules", rule_items: examRules });
            }}
            className="poster-card"
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h2 className="t-row">Exam Rules</h2>
              <button
                type="button"
                onClick={() => setExamRules((prev) => [...prev, ""])}
                className="btn btn-outline"
                style={{ minHeight: 38, padding: "0 12px" }}
              >
                + Rule
              </button>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {examRules.map((r, idx) => (
                <input
                  key={idx}
                  type="text"
                  className="input"
                  value={r}
                  placeholder="New exam rule"
                  onChange={(e) => setExamRules((prev) => prev.map((it, i) => (i === idx ? e.target.value : it)))}
                />
              ))}
            </div>
            <button type="submit" className="btn btn-hoarding" style={{ alignSelf: "flex-start" }}>
              Save Rules
            </button>
          </form>
        </div>
      </div>

      <div className="grid-2" style={{ alignItems: "start", marginBottom: 28 }}>
        <form onSubmit={handleAddQuestion} className="poster-card poster-card--heavy">
          <h2 className="t-row">Add MCQ</h2>
          <div className="field">
            <label className="field-label" htmlFor="q-question_text">
              Question *
            </label>
            <textarea id="q-question_text" className="textarea" required value={qText} onChange={(e) => setQText(e.target.value)} />
          </div>
          <div className="field">
            <label className="field-label" htmlFor="q-question_image">
              Image
            </label>
            <input
              type="file"
              id="q-question_image"
              className="input"
              accept="image/*"
              style={{ paddingTop: 10 }}
              onChange={(e) => setQImage(e.target.files?.[0] || null)}
            />
          </div>
          <div className="form-grid form-grid--2">
            <input type="text" className="input" required placeholder="Option A" value={optA} onChange={(e) => setOptA(e.target.value)} />
            <input type="text" className="input" required placeholder="Option B" value={optB} onChange={(e) => setOptB(e.target.value)} />
            <input type="text" className="input" required placeholder="Option C" value={optC} onChange={(e) => setOptC(e.target.value)} />
            <input type="text" className="input" required placeholder="Option D" value={optD} onChange={(e) => setOptD(e.target.value)} />
            <select className="select" value={correctOpt} onChange={(e) => setCorrectOpt(e.target.value)}>
              <option value="A">Correct: A</option>
              <option value="B">Correct: B</option>
              <option value="C">Correct: C</option>
              <option value="D">Correct: D</option>
            </select>
            <input type="number" className="input" value={qMarks} min={1} onChange={(e) => setQMarks(e.target.value)} />
          </div>
          <button type="submit" className="btn btn-primary" style={{ alignSelf: "flex-start" }}>
            Add Question
          </button>
        </form>

        <div className="poster-card">
          <h2 className="t-row">Question Bank ({questions.length})</h2>
          {questions.length > 0 ? (
            questions.map((q, idx) => (
              <div
                key={q.id}
                style={{
                  padding: "12px 0",
                  borderBottom: "1px solid var(--concrete)",
                  display: "flex",
                  justifyContent: "space-between",
                  gap: 12,
                  alignItems: "flex-start",
                }}
              >
                <div>
                  <strong>
                    {idx + 1}. {q.question_text}
                  </strong>
                  <div className="field-hint">
                    Answer: {q.correct_option} · {q.marks} pt
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleDeleteQuestion(q.id)}
                  className="btn btn-danger"
                  style={{ minHeight: 36, padding: "0 10px" }}
                >
                  Delete
                </button>
              </div>
            ))
          ) : (
            <p className="t-body t-muted">No questions added yet.</p>
          )}
        </div>
      </div>

      <h2 className="t-row" style={{ marginBottom: 14 }}>
        Submissions
      </h2>
      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>Code</th>
              <th>Team</th>
              <th>Reg</th>
              <th>Exam</th>
              <th>Score</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {submissions.length > 0 ? (
              submissions.map((s) => (
                <tr key={s.id}>
                  <td>
                    <Link to={`/fest-manage/registrations/${s.id}/`} style={{ fontWeight: 700, textDecoration: "underline" }}>
                      {s.tracking_code}
                    </Link>
                  </td>
                  <td>
                    {s.team_name}
                    <div className="field-hint">{s.leader_name}</div>
                  </td>
                  <td>
                    <span className="flag flag-band">{s.status}</span>
                  </td>
                  <td>
                    {s.is_locked ? (
                      <span className="flag flag-red">Locked</span>
                    ) : s.submitted_at ? (
                      <span className="flag flag-ok">Submitted</span>
                    ) : s.attempt_id ? (
                      <span className="flag flag-yellow">Active</span>
                    ) : (
                      "—"
                    )}
                  </td>
                  <td>{s.attempt_id && s.submitted_at ? `${s.score} / ${s.total_marks}` : "—"}</td>
                  <td>
                    {s.attempt_id && s.is_locked ? (
                      <button
                        type="button"
                        onClick={() => handleUnlockAttempt(s.attempt_id)}
                        className="flag flag-ok"
                        style={{ border: "none", cursor: "pointer" }}
                      >
                        Unlock
                      </button>
                    ) : null}
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={6} className="t-muted" style={{ textAlign: "center", padding: 24 }}>
                  No registrations yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </>
  );
}
