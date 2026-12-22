import React, { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { apiGet, apiPost } from "../api";

const EMPTY_MEMBER = () => ({
  name: "",
  email: "",
  phone: "",
  student_id: "",
  institution: "",
  department: "",
  tshirt_size: "",
});

export default function RegisterPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const contestSlugParam = searchParams.get("contest") || "";

  const [contests, setContests] = useState([]);
  const [configs, setConfigs] = useState({});
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState([]);

  const [selectedContest, setSelectedContest] = useState("");
  const [teamName, setTeamName] = useState("");
  const [leaderName, setLeaderName] = useState("");
  const [leaderEmail, setLeaderEmail] = useState("");
  const [leaderPhone, setLeaderPhone] = useState("");
  const [leaderStudentId, setLeaderStudentId] = useState("");
  const [institution, setInstitution] = useState("");
  const [department, setDepartment] = useState("");
  const [leaderTshirtSize, setLeaderTshirtSize] = useState("");
  const [idea, setIdea] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("bkash");
  const [transactionId, setTransactionId] = useState("");
  const [members, setMembers] = useState([]);

  useEffect(() => {
    apiGet("/api/register/config/")
      .then((res) => {
        const list = res.contests || [];
        const cfgMap = res.configs || {};
        setContests(list);
        setConfigs(cfgMap);
        if (contestSlugParam) {
          const match = list.find((c) => c.slug === contestSlugParam);
          if (match) setSelectedContest(String(match.id));
        }
      })
      .finally(() => setLoading(false));
  }, [contestSlugParam]);

  const cfg = configs[selectedContest] || null;
  const isFree = cfg ? Boolean(cfg.is_hackathon || cfg.skip_payment || cfg.fee === 0) : false;
  const isTeam = cfg ? cfg.max > 1 : false;

  useEffect(() => {
    if (!cfg) {
      setMembers([]);
      return;
    }
    if (cfg.fixed_university) {
      setInstitution("Dhaka International University");
    }
    const count = Math.max(0, (cfg.max || 1) - 1);
    setMembers((prev) =>
      Array.from({ length: count }, (_, i) => {
        const base = prev[i] ? { ...prev[i] } : EMPTY_MEMBER();
        if (cfg.fixed_university) {
          base.institution = "Dhaka International University";
        }
        return base;
      })
    );
  }, [selectedContest, cfg?.max, cfg?.fixed_university]);

  const updateMember = (idx, field, val) => {
    setMembers((prev) => prev.map((m, i) => (i === idx ? { ...m, [field]: val } : m)));
  };

  const wordCount = (idea || "").trim().split(/\s+/).filter(Boolean).length;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrors([]);
    setSubmitting(true);
    try {
      const res = await apiPost("/api/register/", {
        contest: selectedContest,
        team_name: teamName,
        leader_name: leaderName,
        leader_email: leaderEmail,
        leader_phone: leaderPhone,
        leader_student_id: leaderStudentId,
        institution: cfg?.fixed_university ? "Dhaka International University" : institution,
        department,
        leader_tshirt_size: leaderTshirtSize,
        idea,
        payment_method: paymentMethod,
        transaction_id: transactionId,
        members,
      });
      navigate(`/track/?code=${encodeURIComponent(res.tracking_code)}&registered=1`);
    } catch (err) {
      const errs = err?.data?.errors;
      setErrors(Array.isArray(errs) && errs.length ? errs : [err.message || "Submission failed."]);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <section className="bg-band section-pad--tight rule-heavy-bottom">
        <div className="container-narrow">
          <h1 className="t-section">Team Registration</h1>
          <p className="t-lead t-muted" style={{ marginTop: 10 }}>
            No hidden checkout fees. Submitting generates an instant tracking code for status verification and portal
            login.
          </p>
        </div>
      </section>

      <section className="section-pad--tight bg-poster">
        <div className="container-narrow">
          {errors.length > 0 && (
            <div className="alert alert-err" style={{ marginBottom: 24 }} role="alert">
              <strong>Please correct the following:</strong>
              <ul style={{ margin: "8px 0 0", paddingLeft: 20 }}>
                {errors.map((err, i) => (
                  <li key={i}>{err}</li>
                ))}
              </ul>
            </div>
          )}

          {loading ? (
            <p className="t-label">Loading registration configuration...</p>
          ) : (
            <form onSubmit={handleSubmit} id="regForm" className="poster-card poster-card--heavy" style={{ gap: 24 }}>
              <div className="field">
                <label className="field-label" htmlFor="contestSelect">
                  Competition Segment *
                </label>
                <select
                  name="contest"
                  id="contestSelect"
                  className="select"
                  required
                  value={selectedContest}
                  onChange={(e) => setSelectedContest(e.target.value)}
                >
                  <option value="">Select a segment...</option>
                  {contests.map((c) => (
                    <option key={c.id} value={String(c.id)}>
                      {c.title}
                    </option>
                  ))}
                </select>
              </div>

              {cfg && (
                <div style={{ background: "var(--hoarding)", color: "var(--paint)", padding: "16px 20px" }}>
                  <div
                    style={{
                      display: "flex",
                      flexWrap: "wrap",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: 16,
                    }}
                  >
                    <div>
                      <span className="t-label" style={{ color: "var(--concrete)", display: "block" }}>
                        Format
                      </span>
                      <strong>{cfg.team_label}</strong>
                    </div>
                    <div>
                      <span className="t-label" style={{ color: "var(--concrete)", display: "block" }}>
                        Fee
                      </span>
                      <strong className="t-yellow">{isFree ? "Free (Initial Stage)" : `৳${cfg.fee}`}</strong>
                    </div>
                    <div>
                      <span className="t-label" style={{ color: "var(--concrete)", display: "block" }}>
                        Onsite Slot
                      </span>
                      <strong>{cfg.max_slots ? String(cfg.max_slots) : "Open"}</strong>
                    </div>
                  </div>
                </div>
              )}

              {cfg && !cfg.is_open && (
                <div className="alert alert-err">Registration for this segment is currently closed.</div>
              )}

              {cfg && isTeam && (
                <div className="field">
                  <label className="field-label" htmlFor="team_name">
                    Team Name *
                  </label>
                  <input
                    type="text"
                    id="team_name"
                    name="team_name"
                    className="input"
                    required
                    value={teamName}
                    onChange={(e) => setTeamName(e.target.value)}
                    placeholder="e.g. Neural Falcons"
                  />
                </div>
              )}

              <div>
                <h2 className="t-row" style={{ marginBottom: 16 }}>
                  {isTeam ? "Team Leader (Member 1)" : "Participant Details"}
                </h2>
                <div className="form-grid form-grid--2">
                  <div className="field">
                    <label className="field-label" htmlFor="leader_name">
                      Full Name *
                    </label>
                    <input
                      type="text"
                      id="leader_name"
                      className="input"
                      required
                      value={leaderName}
                      onChange={(e) => setLeaderName(e.target.value)}
                      placeholder="Full name"
                    />
                  </div>
                  <div className="field">
                    <label className="field-label" htmlFor="leader_email">
                      Email Address *
                    </label>
                    <input
                      type="email"
                      id="leader_email"
                      className="input"
                      required
                      value={leaderEmail}
                      onChange={(e) => setLeaderEmail(e.target.value)}
                      placeholder="you@university.edu"
                    />
                  </div>
                  <div className="field">
                    <label className="field-label" htmlFor="leader_phone">
                      Phone Number *
                    </label>
                    <input
                      type="tel"
                      id="leader_phone"
                      className="input"
                      required
                      value={leaderPhone}
                      onChange={(e) => setLeaderPhone(e.target.value)}
                      placeholder="01XXXXXXXXX"
                    />
                  </div>
                  <div className="field">
                    <label className="field-label" htmlFor="leader_student_id">
                      Student ID *
                    </label>
                    <input
                      type="text"
                      id="leader_student_id"
                      className="input"
                      required
                      value={leaderStudentId}
                      onChange={(e) => setLeaderStudentId(e.target.value)}
                      placeholder="e.g. CSE-72-001"
                    />
                  </div>
                  <div className="field">
                    <label className="field-label" htmlFor="institution">
                      University / Institution *
                    </label>
                    <input
                      type="text"
                      id="institution"
                      className="input"
                      required
                      readOnly={Boolean(cfg?.fixed_university)}
                      value={institution}
                      onChange={(e) => setInstitution(e.target.value)}
                      placeholder="University or college"
                    />
                  </div>
                  <div className="field">
                    <label className="field-label" htmlFor="department">
                      Department *
                    </label>
                    <input
                      type="text"
                      id="department"
                      className="input"
                      required
                      value={department}
                      onChange={(e) => setDepartment(e.target.value)}
                      placeholder="e.g. CSE, EEE"
                    />
                  </div>
                  {cfg && cfg.is_tshirt && (
                    <div className="field">
                      <label className="field-label" htmlFor="leader_tshirt_size">
                        T-Shirt Size *
                      </label>
                      <select
                        id="leader_tshirt_size"
                        className="select"
                        required
                        value={leaderTshirtSize}
                        onChange={(e) => setLeaderTshirtSize(e.target.value)}
                      >
                        <option value="">Select size...</option>
                        {["S", "M", "L", "XL", "XXL"].map((sz) => (
                          <option key={sz} value={sz}>
                            {sz}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>
              </div>

              {members.length > 0 && (
                <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
                  {members.map((m, i) => {
                    const memberNum = i + 2;
                    const isRequired = memberNum <= (cfg?.min || 1);
                    return (
                      <div key={memberNum} style={{ background: "var(--band)", border: "1px solid var(--concrete)", padding: 20 }}>
                        <h3 className="t-row" style={{ fontSize: 20, marginBottom: 14 }}>
                          Member {memberNum}{" "}
                          <span className="t-muted" style={{ fontFamily: "var(--font-sans)", fontSize: 13 }}>
                            {isRequired ? "*" : "(Optional)"}
                          </span>
                        </h3>
                        <div className="form-grid form-grid--2">
                          <div className="field">
                            <label className="field-label">Full Name {isRequired ? "*" : ""}</label>
                            <input
                              type="text"
                              className="input"
                              required={isRequired}
                              value={m.name}
                              onChange={(e) => updateMember(i, "name", e.target.value)}
                              placeholder="Full name"
                            />
                          </div>
                          <div className="field">
                            <label className="field-label">Email {isRequired ? "*" : ""}</label>
                            <input
                              type="email"
                              className="input"
                              required={isRequired}
                              value={m.email}
                              onChange={(e) => updateMember(i, "email", e.target.value)}
                              placeholder="Email"
                            />
                          </div>
                          <div className="field">
                            <label className="field-label">Phone {isRequired ? "*" : ""}</label>
                            <input
                              type="tel"
                              className="input"
                              required={isRequired}
                              value={m.phone}
                              onChange={(e) => updateMember(i, "phone", e.target.value)}
                              placeholder="01XXXXXXXXX"
                            />
                          </div>
                          <div className="field">
                            <label className="field-label">Student ID {isRequired ? "*" : ""}</label>
                            <input
                              type="text"
                              className="input"
                              required={isRequired}
                              value={m.student_id}
                              onChange={(e) => updateMember(i, "student_id", e.target.value)}
                              placeholder="Student ID"
                            />
                          </div>
                          <div className="field">
                            <label className="field-label">Institution {isRequired ? "*" : ""}</label>
                            <input
                              type="text"
                              className="input"
                              required={isRequired}
                              readOnly={Boolean(cfg?.fixed_university)}
                              value={m.institution}
                              onChange={(e) => updateMember(i, "institution", e.target.value)}
                              placeholder="Institution"
                            />
                          </div>
                          <div className="field">
                            <label className="field-label">Department {isRequired ? "*" : ""}</label>
                            <input
                              type="text"
                              className="input"
                              required={isRequired}
                              value={m.department}
                              onChange={(e) => updateMember(i, "department", e.target.value)}
                              placeholder="Department"
                            />
                          </div>
                          {cfg?.is_tshirt && (
                            <div className="field">
                              <label className="field-label">T-Shirt Size {isRequired ? "*" : ""}</label>
                              <select
                                className="select"
                                required={isRequired}
                                value={m.tshirt_size}
                                onChange={(e) => updateMember(i, "tshirt_size", e.target.value)}
                              >
                                <option value="">Select size...</option>
                                {["S", "M", "L", "XL", "XXL"].map((s) => (
                                  <option key={s} value={s}>
                                    {s}
                                  </option>
                                ))}
                              </select>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {cfg && cfg.is_hackathon && (
                <div className="field">
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
                    <label className="field-label" htmlFor="ideaInput">
                      Project Idea / Proposal *
                    </label>
                    <span
                      className="t-label"
                      style={{ color: wordCount > 500 ? "var(--taken)" : "var(--halftone)" }}
                    >
                      {wordCount} / 500 words
                    </span>
                  </div>
                  <textarea
                    id="ideaInput"
                    className="textarea"
                    required
                    value={idea}
                    onChange={(e) => setIdea(e.target.value)}
                    placeholder="Summarize your proposed problem, architecture, and impact (max 500 words)..."
                  />
                </div>
              )}

              {cfg && !isFree && (
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: 16,
                    paddingTop: 18,
                    borderTop: "2px solid var(--hoarding)",
                  }}
                >
                  <h2 className="t-row">Payment Verification</h2>
                  <div className="grid-2" style={{ gap: 12 }}>
                    {(cfg.payment_infos || []).map((p, idx) => (
                      <div key={idx} style={{ background: "var(--band)", border: "1px solid var(--concrete)", padding: "14px 16px" }}>
                        <span className="t-label t-red" style={{ display: "block" }}>
                          {p.method}
                        </span>
                        <strong style={{ fontSize: 18, display: "block", marginTop: 4 }}>{p.number}</strong>
                        <span className="field-hint">{p.description || ""}</span>
                      </div>
                    ))}
                  </div>
                  <div className="form-grid form-grid--2">
                    <div className="field">
                      <label className="field-label" htmlFor="payment_method">
                        Payment Method *
                      </label>
                      <select
                        id="payment_method"
                        className="select"
                        value={paymentMethod}
                        onChange={(e) => setPaymentMethod(e.target.value)}
                      >
                        <option value="bkash">bKash</option>
                        <option value="nagad">Nagad</option>
                        <option value="rocket">Rocket</option>
                      </select>
                    </div>
                    <div className="field">
                      <label className="field-label" htmlFor="transaction_id">
                        Transaction ID *
                      </label>
                      <input
                        type="text"
                        id="transaction_id"
                        className="input"
                        required
                        value={transactionId}
                        onChange={(e) => setTransactionId(e.target.value)}
                        placeholder="e.g. TXN8K91P2"
                      />
                    </div>
                  </div>
                </div>
              )}

              {cfg && isFree && (
                <div className="alert">
                  Initial registration for this segment is free. Payment applies only if your team advances to the onsite
                  stage.
                </div>
              )}

              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 16,
                  paddingTop: 8,
                }}
              >
                <span className="field-hint">
                  Submitting creates a participant portal account using your tracking code.
                </span>
                <button
                  type="submit"
                  className="btn btn-primary btn-mobile-full"
                  disabled={!cfg || !cfg.is_open || submitting}
                  style={{ opacity: !cfg || cfg.is_open ? 1 : 0.45 }}
                >
                  {submitting ? "Submitting..." : "Submit Registration \u2192"}
                </button>
              </div>
            </form>
          )}
        </div>
      </section>
    </>
  );
}
