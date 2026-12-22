import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { apiGet, apiPost } from "../api";
import { useAuth } from "../context/AuthContext";

export default function ClubPartnerPage() {
  const { site_config } = useAuth();
  const cfg = site_config || {};
  const [whatsappUrl, setWhatsappUrl] = useState("");
  const [clubName, setClubName] = useState("");
  const [universityName, setUniversityName] = useState("");
  const [representativeName, setRepresentativeName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [logoFile, setLogoFile] = useState(null);
  const [errors, setErrors] = useState([]);
  const [submittedClub, setSubmittedClub] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    apiGet("/api/club-partner/")
      .then((res) => setWhatsappUrl(res.whatsapp_url || ""))
      .catch(() => {});
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrors([]);
    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append("club_name", clubName);
      fd.append("university_name", universityName);
      fd.append("representative_name", representativeName);
      fd.append("email", email);
      fd.append("phone", phone);
      if (logoFile) fd.append("logo", logoFile);

      const res = await apiPost("/api/club-partner/", fd, true);
      setSubmittedClub(res.submitted_club || clubName);
      if (res.whatsapp_url) setWhatsappUrl(res.whatsapp_url);
    } catch (err) {
      const errs = err?.data?.errors;
      setErrors(Array.isArray(errs) && errs.length ? errs : [err.message || "Submission failed."]);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <section className="bg-band section-pad--tight rule-heavy-bottom">
        <div className="container-narrow">
          <h1 className="t-section">{cfg.club_partner_page_title || "Club Partner"}</h1>
          <p className="t-lead t-muted" style={{ marginTop: 10 }}>
            {cfg.club_partner_page_subtitle ||
              "Register your university engineering or computing club as an official campus partner for 2027."}
          </p>
        </div>
      </section>

      <section className="section-pad--tight bg-poster">
        <div className="container-narrow">
          {submittedClub ? (
            <div className="poster-card poster-card--heavy" style={{ gap: 20 }}>
              <span className="flag flag-ok" style={{ alignSelf: "flex-start" }}>
                Received
              </span>
              <h2 className="t-band">Application Received for {submittedClub}</h2>
              <p className="t-body t-muted">
                Your submission is queued for organizer approval. Once approved, your club logo will appear on the
                official fest page.
              </p>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
                {whatsappUrl && (
                  <a href={whatsappUrl} target="_blank" rel="noopener" className="btn btn-primary btn-mobile-full">
                    Join Partner WhatsApp &rarr;
                  </a>
                )}
                <Link to="/" className="btn btn-outline btn-mobile-full">
                  Back Home
                </Link>
              </div>
            </div>
          ) : (
            <>
              {errors.length > 0 && (
                <div className="alert alert-err" style={{ marginBottom: 24 }} role="alert">
                  <strong>Please fix the following errors:</strong>
                  <ul style={{ margin: "8px 0 0", paddingLeft: 20 }}>
                    {errors.map((err, i) => (
                      <li key={i}>{err}</li>
                    ))}
                  </ul>
                </div>
              )}

              <form onSubmit={handleSubmit} className="poster-card poster-card--heavy" style={{ gap: 22 }}>
                <div className="form-grid form-grid--2">
                  <div className="field">
                    <label className="field-label" htmlFor="club_name">
                      Club Name *
                    </label>
                    <input
                      type="text"
                      id="club_name"
                      className="input"
                      required
                      value={clubName}
                      onChange={(e) => setClubName(e.target.value)}
                      placeholder="e.g. DIU Computer Programming Club"
                    />
                  </div>
                  <div className="field">
                    <label className="field-label" htmlFor="university_name">
                      University / Institution *
                    </label>
                    <input
                      type="text"
                      id="university_name"
                      className="input"
                      required
                      value={universityName}
                      onChange={(e) => setUniversityName(e.target.value)}
                      placeholder="University name"
                    />
                  </div>
                  <div className="field">
                    <label className="field-label" htmlFor="representative_name">
                      Representative Name *
                    </label>
                    <input
                      type="text"
                      id="representative_name"
                      className="input"
                      required
                      value={representativeName}
                      onChange={(e) => setRepresentativeName(e.target.value)}
                      placeholder="Full name"
                    />
                  </div>
                  <div className="field">
                    <label className="field-label" htmlFor="email">
                      Email *
                    </label>
                    <input
                      type="email"
                      id="email"
                      className="input"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="club@university.edu"
                    />
                  </div>
                  <div className="field">
                    <label className="field-label" htmlFor="phone">
                      Phone (WhatsApp) *
                    </label>
                    <input
                      type="tel"
                      id="phone"
                      className="input"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="01XXXXXXXXX"
                    />
                  </div>
                  <div className="field">
                    <label className="field-label" htmlFor="logo">
                      Club Logo *
                    </label>
                    <input
                      type="file"
                      id="logo"
                      className="input"
                      accept="image/*"
                      required
                      style={{ paddingTop: 10 }}
                      onChange={(e) => setLogoFile(e.target.files?.[0] || null)}
                    />
                  </div>
                </div>

                <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 14 }}>
                  {whatsappUrl ? (
                    <a href={whatsappUrl} target="_blank" rel="noopener" className="btn btn-outline btn-mobile-full">
                      Partner WhatsApp
                    </a>
                  ) : (
                    <span />
                  )}
                  <button type="submit" disabled={submitting} className="btn btn-primary btn-mobile-full">
                    {submitting ? "Submitting..." : "Submit Application \u2192"}
                  </button>
                </div>
              </form>
            </>
          )}
        </div>
      </section>
    </>
  );
}
