import React, { useEffect, useState } from "react";
import { apiGet, apiPost } from "../../api";
import { useAuth } from "../../context/AuthContext";

const TABS = [
  ["brand", "Brand & Nav"],
  ["hero", "Hero & Photos"],
  ["home", "Home Sections"],
  ["venue", "Venue & Map"],
  ["pages", "Pages & Policy"],
  ["footer", "Footer & Links"],
  ["security", "Password"],
];

export default function ManageSiteSettings() {
  const { showFlash, refreshBootstrap } = useAuth();
  const [tab, setTab] = useState("brand");
  const [cfg, setCfg] = useState(null);
  const [sponsorTitles, setSponsorTitles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [currPass, setCurrPass] = useState("");
  const [newPass, setNewPass] = useState("");
  const [confPass, setConfPass] = useState("");
  const [changingPass, setChangingPass] = useState(false);

  useEffect(() => {
    apiGet("/api/manage/site-settings/")
      .then((res) => {
        setCfg(res.site_config || {});
        setSponsorTitles(res.sponsor_section_titles || []);
      })
      .catch((err) => showFlash(err.message || "Failed to load site settings.", "error"))
      .finally(() => setLoading(false));
  }, [showFlash]);

  const setField = (key, val) => setCfg((prev) => ({ ...prev, [key]: val }));

  const uploadAsset = async (file, prefix, onDone) => {
    if (!file) return;
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("prefix", prefix);
      const res = await apiPost("/api/manage/upload/", fd, true);
      if (res.url) {
        onDone(res.url);
        showFlash("Image uploaded. Click Save Settings to apply.", "ok");
      }
    } catch (err) {
      showFlash(err.message || "Upload failed.", "error");
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!cfg) return;
    setSaving(true);
    try {
      const res = await apiPost("/api/manage/site-settings/", cfg);
      if (res.site_config) setCfg(res.site_config);
      await refreshBootstrap();
      showFlash(res.message || "Site settings saved.", "ok");
    } catch (err) {
      showFlash(err.message || "Save failed.", "error");
    } finally {
      setSaving(false);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setChangingPass(true);
    try {
      const res = await apiPost("/api/manage/change-password/", {
        current_password: currPass,
        new_password: newPass,
        confirm_password: confPass,
      });
      showFlash(res.message || "Password updated.", "ok");
      setCurrPass("");
      setNewPass("");
      setConfPass("");
    } catch (err) {
      showFlash(err.message || "Failed to update password.", "error");
    } finally {
      setChangingPass(false);
    }
  };

  if (loading || !cfg) {
    return <p className="t-label">Loading site settings...</p>;
  }

  const navLinks = Array.isArray(cfg.nav_links) ? cfg.nav_links : [];
  const heroPhotos = Array.isArray(cfg.hero_ring_photos) ? cfg.hero_ring_photos : [];
  const stepsItems = Array.isArray(cfg.steps_items) ? cfg.steps_items : [];
  const policySections = Array.isArray(cfg.data_protection_sections) ? cfg.data_protection_sections : [];
  const quickLinks = Array.isArray(cfg.footer_quick_links) ? cfg.footer_quick_links : [];

  return (
    <>
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "space-between",
          alignItems: "flex-end",
          gap: 16,
          marginBottom: 20,
        }}
      >
        <div>
          <h1 className="t-band">Site Settings</h1>
          <p className="field-hint" style={{ marginTop: 4 }}>
            Edit every text, banner, image, link, map, and policy across the entire website.
          </p>
        </div>
      </div>

      <div className="filter-bar" style={{ marginBottom: 24 }} role="tablist" aria-label="Settings sections">
        {TABS.map(([k, lbl]) => (
          <button
            key={k}
            type="button"
            className={`filter-chip${tab === k ? " is-active" : ""}`}
            onClick={() => setTab(k)}
          >
            {lbl}
          </button>
        ))}
      </div>

      {tab === "security" ? (
        <form onSubmit={handlePasswordChange} className="poster-card poster-card--heavy" style={{ maxWidth: 520, gap: 18 }}>
          <h2 className="t-row">Change Organizer / Faculty Password</h2>
          <div className="field">
            <label className="field-label" htmlFor="currPass">
              Current Password *
            </label>
            <input
              type="password"
              id="currPass"
              className="input"
              required
              value={currPass}
              onChange={(e) => setCurrPass(e.target.value)}
            />
          </div>
          <div className="field">
            <label className="field-label" htmlFor="newPass">
              New Password *
            </label>
            <input
              type="password"
              id="newPass"
              className="input"
              required
              minLength={6}
              value={newPass}
              onChange={(e) => setNewPass(e.target.value)}
            />
          </div>
          <div className="field">
            <label className="field-label" htmlFor="confPass">
              Confirm New Password *
            </label>
            <input
              type="password"
              id="confPass"
              className="input"
              required
              minLength={6}
              value={confPass}
              onChange={(e) => setConfPass(e.target.value)}
            />
          </div>
          <button type="submit" className="btn btn-primary" disabled={changingPass} style={{ alignSelf: "flex-start" }}>
            {changingPass ? "Updating..." : "Update Password"}
          </button>
        </form>
      ) : (
        <form onSubmit={handleSave} className="poster-card poster-card--heavy" style={{ gap: 22 }}>
          {tab === "brand" && (
            <>
              <h2 className="t-row">Identity &amp; Navigation</h2>
              <div className="form-grid form-grid--2">
                <div className="field">
                  <label className="field-label">Fest Title</label>
                  <input type="text" className="input" value={cfg.site_title || ""} onChange={(e) => setField("site_title", e.target.value)} />
                </div>
                <div className="field">
                  <label className="field-label">Short Code (Mobile Menu)</label>
                  <input type="text" className="input" value={cfg.site_short_name || ""} onChange={(e) => setField("site_short_name", e.target.value)} />
                </div>
                <div className="field">
                  <label className="field-label">Tagline</label>
                  <input type="text" className="input" value={cfg.site_tagline || ""} onChange={(e) => setField("site_tagline", e.target.value)} />
                </div>
                <div className="field">
                  <label className="field-label">Event Dates Label</label>
                  <input type="text" className="input" value={cfg.event_dates_label || ""} onChange={(e) => setField("event_dates_label", e.target.value)} />
                </div>
              </div>

              <div className="form-grid form-grid--2" style={{ alignItems: "end" }}>
                <div className="field">
                  <label className="field-label">Site Logo URL</label>
                  <input type="text" className="input" value={cfg.site_logo || ""} onChange={(e) => setField("site_logo", e.target.value)} />
                </div>
                <div className="field">
                  <label className="field-label">Upload New Logo</label>
                  <input
                    type="file"
                    accept="image/*"
                    className="input"
                    onChange={(e) => uploadAsset(e.target.files?.[0], "logo_", (url) => setField("site_logo", url))}
                  />
                </div>
              </div>

              {cfg.site_logo && (
                <div>
                  <img src={cfg.site_logo} alt="Site logo preview" style={{ height: 56, objectFit: "contain", border: "1px solid var(--concrete)", padding: 4, background: "#fff" }} />
                </div>
              )}

              <div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
                  <h3 className="t-row" style={{ fontSize: 18 }}>
                    Desktop Navbar Links
                  </h3>
                  <button
                    type="button"
                    className="btn btn-outline"
                    style={{ minHeight: 36, padding: "0 12px" }}
                    onClick={() => setField("nav_links", [...navLinks, { label: "New Link", path: "/", exact: false, enabled: true }])}
                  >
                    + Add Link
                  </button>
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  {navLinks.map((lnk, idx) => (
                    <div key={idx} style={{ display: "grid", gridTemplateColumns: "1fr 1fr auto auto auto", gap: 8, alignItems: "center" }}>
                      <input
                        type="text"
                        className="input"
                        placeholder="Label"
                        value={lnk.label || ""}
                        onChange={(e) =>
                          setField(
                            "nav_links",
                            navLinks.map((it, i) => (i === idx ? { ...it, label: e.target.value } : it))
                          )
                        }
                      />
                      <input
                        type="text"
                        className="input"
                        placeholder="/path/"
                        value={lnk.path || ""}
                        onChange={(e) =>
                          setField(
                            "nav_links",
                            navLinks.map((it, i) => (i === idx ? { ...it, path: e.target.value } : it))
                          )
                        }
                      />
                      <label className="check-row">
                        <input
                          type="checkbox"
                          checked={lnk.enabled !== false}
                          onChange={(e) =>
                            setField(
                              "nav_links",
                              navLinks.map((it, i) => (i === idx ? { ...it, enabled: e.target.checked } : it))
                            )
                          }
                        />{" "}
                        Show
                      </label>
                      <label className="check-row">
                        <input
                          type="checkbox"
                          checked={Boolean(lnk.exact)}
                          onChange={(e) =>
                            setField(
                              "nav_links",
                              navLinks.map((it, i) => (i === idx ? { ...it, exact: e.target.checked } : it))
                            )
                          }
                        />{" "}
                        Exact
                      </label>
                      <button
                        type="button"
                        className="btn btn-danger"
                        style={{ minHeight: 36, padding: "0 10px" }}
                        onClick={() => setField("nav_links", navLinks.filter((_, i) => i !== idx))}
                      >
                        &times;
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}

          {tab === "hero" && (
            <>
              <h2 className="t-row">Doors Hero, 3D Ring &amp; Statement Banner</h2>
              <div className="form-grid form-grid--2">
                <div className="field">
                  <label className="field-label">Doors Stage Headline (line 2)</label>
                  <input type="text" className="input" value={cfg.hero_doors_suffix || ""} onChange={(e) => setField("hero_doors_suffix", e.target.value)} />
                </div>
                <div className="field">
                  <label className="field-label">Doors CTA Button Label</label>
                  <input type="text" className="input" value={cfg.hero_doors_cta || ""} onChange={(e) => setField("hero_doors_cta", e.target.value)} />
                </div>
                <div className="field">
                  <label className="field-label">Statement Line 2</label>
                  <input type="text" className="input" value={cfg.hero_statement_suffix || ""} onChange={(e) => setField("hero_statement_suffix", e.target.value)} />
                </div>
              </div>
              <div className="field">
                <label className="field-label">Statement Description</label>
                <textarea className="textarea" value={cfg.hero_statement_lead || ""} onChange={(e) => setField("hero_statement_lead", e.target.value)} />
              </div>

              <div>
                <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 10, marginBottom: 12 }}>
                  <h3 className="t-row" style={{ fontSize: 18 }}>
                    3D Ring Card Photos ({heroPhotos.length})
                  </h3>
                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) =>
                        uploadAsset(e.target.files?.[0], "hero_", (url) => setField("hero_ring_photos", [...heroPhotos, url]))
                      }
                    />
                    <button
                      type="button"
                      className="btn btn-outline"
                      style={{ minHeight: 36, padding: "0 12px" }}
                      onClick={() => setField("hero_ring_photos", [...heroPhotos, ""])}
                    >
                      + Add Photo URL
                    </button>
                  </div>
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                  {heroPhotos.map((src, idx) => (
                    <div key={idx} style={{ display: "flex", gap: 10, alignItems: "center" }}>
                      {src && <img src={src} alt="" style={{ width: 52, height: 36, objectFit: "cover", border: "1px solid var(--concrete)" }} />}
                      <input
                        type="text"
                        className="input"
                        style={{ flex: 1 }}
                        value={src}
                        placeholder="/static/images/... or https://..."
                        onChange={(e) =>
                          setField(
                            "hero_ring_photos",
                            heroPhotos.map((u, i) => (i === idx ? e.target.value : u))
                          )
                        }
                      />
                      <button
                        type="button"
                        className="btn btn-danger"
                        style={{ minHeight: 36, padding: "0 10px" }}
                        onClick={() => setField("hero_ring_photos", heroPhotos.filter((_, i) => i !== idx))}
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}

          {tab === "home" && (
            <>
              <h2 className="t-row">Home Page Headings &amp; Sections</h2>
              <div className="form-grid form-grid--2">
                <div className="field">
                  <label className="field-label">Segments Section Heading</label>
                  <input type="text" className="input" value={cfg.segments_heading || ""} onChange={(e) => setField("segments_heading", e.target.value)} />
                </div>
                <div className="field">
                  <label className="field-label">Segments CTA Button</label>
                  <input type="text" className="input" value={cfg.segments_cta_label || ""} onChange={(e) => setField("segments_cta_label", e.target.value)} />
                </div>
                <div className="field">
                  <label className="field-label">Schedule Section Heading</label>
                  <input type="text" className="input" value={cfg.schedule_section_heading || ""} onChange={(e) => setField("schedule_section_heading", e.target.value)} />
                </div>
                <div className="field">
                  <label className="field-label">Capacity Badge</label>
                  <input type="text" className="input" value={cfg.capacity_badge || ""} onChange={(e) => setField("capacity_badge", e.target.value)} />
                </div>
                <div className="field">
                  <label className="field-label">Capacity Heading</label>
                  <input type="text" className="input" value={cfg.capacity_heading || ""} onChange={(e) => setField("capacity_heading", e.target.value)} />
                </div>
                <div className="field">
                  <label className="field-label">Guests Heading</label>
                  <input type="text" className="input" value={cfg.guests_heading || ""} onChange={(e) => setField("guests_heading", e.target.value)} />
                </div>
              </div>

              <div className="form-grid form-grid--3" style={{ gridTemplateColumns: "repeat(auto-fit,minmax(220px,1fr))", gap: 14 }}>
                <div className="poster-card" style={{ padding: 14 }}>
                  <strong className="t-label t-red">Day 1 Column</strong>
                  <input type="text" className="input" placeholder="Badge" value={cfg.day1_badge || ""} onChange={(e) => setField("day1_badge", e.target.value)} />
                  <input type="text" className="input" placeholder="Title" value={cfg.day1_title || ""} onChange={(e) => setField("day1_title", e.target.value)} />
                  <input type="text" className="input" placeholder="Empty text" value={cfg.day1_empty || ""} onChange={(e) => setField("day1_empty", e.target.value)} />
                </div>
                <div className="poster-card" style={{ padding: 14 }}>
                  <strong className="t-label t-red">Day 2 Column</strong>
                  <input type="text" className="input" placeholder="Badge" value={cfg.day2_badge || ""} onChange={(e) => setField("day2_badge", e.target.value)} />
                  <input type="text" className="input" placeholder="Title" value={cfg.day2_title || ""} onChange={(e) => setField("day2_title", e.target.value)} />
                  <input type="text" className="input" placeholder="Empty text" value={cfg.day2_empty || ""} onChange={(e) => setField("day2_empty", e.target.value)} />
                </div>
                <div className="poster-card" style={{ padding: 14 }}>
                  <strong className="t-label t-red">Updates Column</strong>
                  <input type="text" className="input" placeholder="Badge" value={cfg.bulletins_badge || ""} onChange={(e) => setField("bulletins_badge", e.target.value)} />
                  <input type="text" className="input" placeholder="Title" value={cfg.bulletins_title || ""} onChange={(e) => setField("bulletins_title", e.target.value)} />
                  <input type="text" className="input" placeholder="Empty text" value={cfg.bulletins_empty || ""} onChange={(e) => setField("bulletins_empty", e.target.value)} />
                </div>
              </div>

              <div className="field">
                <label className="field-label">Fee Banner Heading</label>
                <input type="text" className="input" value={cfg.fee_banner_heading || ""} onChange={(e) => setField("fee_banner_heading", e.target.value)} />
              </div>
              <div className="field">
                <label className="field-label">Fee Banner Subtext</label>
                <textarea className="textarea" value={cfg.fee_banner_body || ""} onChange={(e) => setField("fee_banner_body", e.target.value)} />
              </div>

              <div className="form-grid form-grid--2">
                <div className="field">
                  <label className="field-label">Facts — Prize Label</label>
                  <input type="text" className="input" value={cfg.facts_prize_label || ""} onChange={(e) => setField("facts_prize_label", e.target.value)} />
                </div>
                <div className="field">
                  <label className="field-label">Facts — Segments Label</label>
                  <input type="text" className="input" value={cfg.facts_segments_label || ""} onChange={(e) => setField("facts_segments_label", e.target.value)} />
                </div>
                <div className="field">
                  <label className="field-label">Facts — Prize Description</label>
                  <input type="text" className="input" value={cfg.facts_prize_subtext || ""} onChange={(e) => setField("facts_prize_subtext", e.target.value)} />
                </div>
                <div className="field">
                  <label className="field-label">Facts — Segments Description</label>
                  <input type="text" className="input" value={cfg.facts_segments_subtext || ""} onChange={(e) => setField("facts_segments_subtext", e.target.value)} />
                </div>
              </div>

              <div className="form-grid form-grid--2">
                <div className="field">
                  <label className="field-label">Steps Heading</label>
                  <input type="text" className="input" value={cfg.steps_heading || ""} onChange={(e) => setField("steps_heading", e.target.value)} />
                </div>
                <div className="field">
                  <label className="field-label">Steps CTA Button</label>
                  <input type="text" className="input" value={cfg.steps_cta_label || ""} onChange={(e) => setField("steps_cta_label", e.target.value)} />
                </div>
              </div>

              <div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
                  <h3 className="t-row" style={{ fontSize: 18 }}>
                    Onboarding Step Cards
                  </h3>
                  <button
                    type="button"
                    className="btn btn-outline"
                    style={{ minHeight: 36, padding: "0 12px" }}
                    onClick={() =>
                      setField("steps_items", [
                        ...stepsItems,
                        { num: String(stepsItems.length + 1).padStart(2, "0"), title: "", description: "" },
                      ])
                    }
                  >
                    + Add Step
                  </button>
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  {stepsItems.map((st, idx) => (
                    <div key={idx} style={{ display: "grid", gridTemplateColumns: "80px 1fr 2fr auto", gap: 8, alignItems: "center" }}>
                      <input
                        type="text"
                        className="input"
                        value={st.num || ""}
                        placeholder="01"
                        onChange={(e) =>
                          setField(
                            "steps_items",
                            stepsItems.map((it, i) => (i === idx ? { ...it, num: e.target.value } : it))
                          )
                        }
                      />
                      <input
                        type="text"
                        className="input"
                        value={st.title || ""}
                        placeholder="Step title"
                        onChange={(e) =>
                          setField(
                            "steps_items",
                            stepsItems.map((it, i) => (i === idx ? { ...it, title: e.target.value } : it))
                          )
                        }
                      />
                      <input
                        type="text"
                        className="input"
                        value={st.description || ""}
                        placeholder="Step description"
                        onChange={(e) =>
                          setField(
                            "steps_items",
                            stepsItems.map((it, i) => (i === idx ? { ...it, description: e.target.value } : it))
                          )
                        }
                      />
                      <button
                        type="button"
                        className="btn btn-danger"
                        style={{ minHeight: 36, padding: "0 10px" }}
                        onClick={() => setField("steps_items", stepsItems.filter((_, i) => i !== idx))}
                      >
                        &times;
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="form-grid form-grid--2">
                <div className="field">
                  <label className="field-label">Partners Heading (Dark part)</label>
                  <input type="text" className="input" value={cfg.partners_heading_prefix || ""} onChange={(e) => setField("partners_heading_prefix", e.target.value)} />
                </div>
                <div className="field">
                  <label className="field-label">Partners Heading (Red accent)</label>
                  <input type="text" className="input" value={cfg.partners_heading_accent || ""} onChange={(e) => setField("partners_heading_accent", e.target.value)} />
                </div>
                <div className="field">
                  <label className="field-label">Partners Description</label>
                  <input type="text" className="input" value={cfg.partners_subtext || ""} onChange={(e) => setField("partners_subtext", e.target.value)} />
                </div>
                <div className="field">
                  <label className="field-label">Partners CTA Button</label>
                  <input type="text" className="input" value={cfg.partners_cta_label || ""} onChange={(e) => setField("partners_cta_label", e.target.value)} />
                </div>
              </div>
            </>
          )}

          {tab === "venue" && (
            <>
              <h2 className="t-row">Venue &amp; Google Maps</h2>
              <div className="form-grid form-grid--2">
                <div className="field">
                  <label className="field-label">Badge Label</label>
                  <input type="text" className="input" value={cfg.venue_flag || ""} onChange={(e) => setField("venue_flag", e.target.value)} />
                </div>
                <div className="field">
                  <label className="field-label">Map Pin Label</label>
                  <input type="text" className="input" value={cfg.venue_pin_label || ""} onChange={(e) => setField("venue_pin_label", e.target.value)} />
                </div>
                <div className="field">
                  <label className="field-label">Venue Heading (Dark part)</label>
                  <input type="text" className="input" value={cfg.venue_title_prefix || ""} onChange={(e) => setField("venue_title_prefix", e.target.value)} />
                </div>
                <div className="field">
                  <label className="field-label">Venue Heading (Red accent)</label>
                  <input type="text" className="input" value={cfg.venue_title_accent || ""} onChange={(e) => setField("venue_title_accent", e.target.value)} />
                </div>
                <div className="field">
                  <label className="field-label">Venue Name</label>
                  <input type="text" className="input" value={cfg.venue_name || ""} onChange={(e) => setField("venue_name", e.target.value)} />
                </div>
                <div className="field">
                  <label className="field-label">Full Address</label>
                  <input type="text" className="input" value={cfg.venue_address || ""} onChange={(e) => setField("venue_address", e.target.value)} />
                </div>
              </div>
              <div className="field">
                <label className="field-label">Google Maps Search URL</label>
                <input type="url" className="input" value={cfg.venue_maps_search_url || ""} onChange={(e) => setField("venue_maps_search_url", e.target.value)} />
              </div>
              <div className="field">
                <label className="field-label">Google Maps Directions URL</label>
                <input type="url" className="input" value={cfg.venue_maps_dir_url || ""} onChange={(e) => setField("venue_maps_dir_url", e.target.value)} />
              </div>
              <div className="field">
                <label className="field-label">Google Maps Embed URL (iframe src)</label>
                <input type="url" className="input" value={cfg.venue_maps_embed_url || ""} onChange={(e) => setField("venue_maps_embed_url", e.target.value)} />
              </div>
            </>
          )}

          {tab === "pages" && (
            <>
              <h2 className="t-row">Sub-Pages &amp; Data Protection Policy</h2>
              <div className="form-grid form-grid--2">
                <div className="field">
                  <label className="field-label">Segments Page Title</label>
                  <input type="text" className="input" value={cfg.contests_page_title || ""} onChange={(e) => setField("contests_page_title", e.target.value)} />
                </div>
                <div className="field">
                  <label className="field-label">Segments Page Subtitle</label>
                  <input type="text" className="input" value={cfg.contests_page_subtitle || ""} onChange={(e) => setField("contests_page_subtitle", e.target.value)} />
                </div>
                <div className="field">
                  <label className="field-label">Schedule Page Title</label>
                  <input type="text" className="input" value={cfg.schedule_page_title || ""} onChange={(e) => setField("schedule_page_title", e.target.value)} />
                </div>
                <div className="field">
                  <label className="field-label">Schedule Page Subtitle</label>
                  <input type="text" className="input" value={cfg.schedule_page_subtitle || ""} onChange={(e) => setField("schedule_page_subtitle", e.target.value)} />
                </div>
                <div className="field">
                  <label className="field-label">Schedule Day 1 Tab</label>
                  <input type="text" className="input" value={cfg.schedule_day1_tab || ""} onChange={(e) => setField("schedule_day1_tab", e.target.value)} />
                </div>
                <div className="field">
                  <label className="field-label">Schedule Day 2 Tab</label>
                  <input type="text" className="input" value={cfg.schedule_day2_tab || ""} onChange={(e) => setField("schedule_day2_tab", e.target.value)} />
                </div>
                <div className="field">
                  <label className="field-label">Antiquity Page Title</label>
                  <input type="text" className="input" value={cfg.antiquity_page_title || ""} onChange={(e) => setField("antiquity_page_title", e.target.value)} />
                </div>
                <div className="field">
                  <label className="field-label">Antiquity Page Subtitle</label>
                  <input type="text" className="input" value={cfg.antiquity_page_subtitle || ""} onChange={(e) => setField("antiquity_page_subtitle", e.target.value)} />
                </div>
                <div className="field">
                  <label className="field-label">Club Partner Page Title</label>
                  <input type="text" className="input" value={cfg.club_partner_page_title || ""} onChange={(e) => setField("club_partner_page_title", e.target.value)} />
                </div>
                <div className="field">
                  <label className="field-label">Club Partner Page Subtitle</label>
                  <input type="text" className="input" value={cfg.club_partner_page_subtitle || ""} onChange={(e) => setField("club_partner_page_subtitle", e.target.value)} />
                </div>
                <div className="field">
                  <label className="field-label">Club Partner WhatsApp Invite URL</label>
                  <input type="url" className="input" value={cfg.club_partner_whatsapp_url || ""} onChange={(e) => setField("club_partner_whatsapp_url", e.target.value)} />
                </div>
                <div className="field">
                  <label className="field-label">Support Page Title</label>
                  <input type="text" className="input" value={cfg.support_page_title || ""} onChange={(e) => setField("support_page_title", e.target.value)} />
                </div>
                <div className="field">
                  <label className="field-label">Support Page Subtitle</label>
                  <input type="text" className="input" value={cfg.support_page_subtitle || ""} onChange={(e) => setField("support_page_subtitle", e.target.value)} />
                </div>
                <div className="field">
                  <label className="field-label">Data Protection Page Title</label>
                  <input type="text" className="input" value={cfg.data_protection_title || ""} onChange={(e) => setField("data_protection_title", e.target.value)} />
                </div>
                <div className="field">
                  <label className="field-label">Data Protection Subtitle</label>
                  <input type="text" className="input" value={cfg.data_protection_subtitle || ""} onChange={(e) => setField("data_protection_subtitle", e.target.value)} />
                </div>
              </div>

              <div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
                  <h3 className="t-row" style={{ fontSize: 18 }}>
                    Data Protection Clauses
                  </h3>
                  <button
                    type="button"
                    className="btn btn-outline"
                    style={{ minHeight: 36, padding: "0 12px" }}
                    onClick={() => setField("data_protection_sections", [...policySections, { title: "", body: "" }])}
                  >
                    + Add Clause
                  </button>
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                  {policySections.map((sec, idx) => (
                    <div key={idx} className="poster-card" style={{ padding: 14, gap: 10 }}>
                      <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                        <input
                          type="text"
                          className="input"
                          style={{ flex: 1 }}
                          placeholder="Section title"
                          value={sec.title || ""}
                          onChange={(e) =>
                            setField(
                              "data_protection_sections",
                              policySections.map((it, i) => (i === idx ? { ...it, title: e.target.value } : it))
                            )
                          }
                        />
                        <button
                          type="button"
                          className="btn btn-danger"
                          style={{ minHeight: 36, padding: "0 10px" }}
                          onClick={() => setField("data_protection_sections", policySections.filter((_, i) => i !== idx))}
                        >
                          Remove
                        </button>
                      </div>
                      <textarea
                        className="textarea"
                        placeholder="Clause body"
                        value={sec.body || ""}
                        onChange={(e) =>
                          setField(
                            "data_protection_sections",
                            policySections.map((it, i) => (i === idx ? { ...it, body: e.target.value } : it))
                          )
                        }
                      />
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}

          {tab === "footer" && (
            <>
              <h2 className="t-row">Footer Branding, Host &amp; Quick Links</h2>
              <div className="field">
                <label className="field-label">Footer Description</label>
                <textarea className="textarea" value={cfg.footer_description || ""} onChange={(e) => setField("footer_description", e.target.value)} />
              </div>

              <div className="form-grid form-grid--2">
                <div className="field">
                  <label className="field-label">Host Label</label>
                  <input type="text" className="input" value={cfg.footer_host_label || ""} onChange={(e) => setField("footer_host_label", e.target.value)} />
                </div>
                <div className="field">
                  <label className="field-label">Host Name</label>
                  <input type="text" className="input" value={cfg.footer_host_name || ""} onChange={(e) => setField("footer_host_name", e.target.value)} />
                </div>
                <div className="field">
                  <label className="field-label">Host Website URL</label>
                  <input type="url" className="input" value={cfg.footer_host_url || ""} onChange={(e) => setField("footer_host_url", e.target.value)} />
                </div>
                <div className="field">
                  <label className="field-label">Host Logo URL</label>
                  <input type="text" className="input" value={cfg.footer_host_logo || ""} onChange={(e) => setField("footer_host_logo", e.target.value)} />
                </div>
              </div>

              <div className="field">
                <label className="field-label">Upload New Host Logo</label>
                <input
                  type="file"
                  accept="image/*"
                  className="input"
                  onChange={(e) => uploadAsset(e.target.files?.[0], "host_", (url) => setField("footer_host_logo", url))}
                />
              </div>

              <div className="form-grid form-grid--2">
                <div className="field">
                  <label className="field-label">Copyright Line</label>
                  <input type="text" className="input" value={cfg.footer_copyright || ""} onChange={(e) => setField("footer_copyright", e.target.value)} />
                </div>
                <div className="field">
                  <label className="field-label">Credits Prefix</label>
                  <input type="text" className="input" value={cfg.footer_credits_prefix || ""} onChange={(e) => setField("footer_credits_prefix", e.target.value)} />
                </div>
                <div className="field">
                  <label className="field-label">Credits Name</label>
                  <input type="text" className="input" value={cfg.footer_credits_name || ""} onChange={(e) => setField("footer_credits_name", e.target.value)} />
                </div>
                <div className="field">
                  <label className="field-label">Credits Website URL</label>
                  <input type="url" className="input" value={cfg.footer_credits_url || ""} onChange={(e) => setField("footer_credits_url", e.target.value)} />
                </div>
              </div>

              <div className="field">
                <label className="field-label">Footer Sponsor Section Names (comma-separated, leave blank for default)</label>
                <input
                  type="text"
                  className="input"
                  placeholder={sponsorTitles.join(", ")}
                  value={cfg.footer_sponsor_sections || ""}
                  onChange={(e) => setField("footer_sponsor_sections", e.target.value)}
                />
                {sponsorTitles.length > 0 && (
                  <span className="field-hint">Active sponsor sections: {sponsorTitles.join(", ")}</span>
                )}
              </div>

              <div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
                  <h3 className="t-row" style={{ fontSize: 18 }}>
                    Footer Quick Links
                  </h3>
                  <button
                    type="button"
                    className="btn btn-outline"
                    style={{ minHeight: 36, padding: "0 12px" }}
                    onClick={() => setField("footer_quick_links", [...quickLinks, { label: "New Link", path: "/" }])}
                  >
                    + Add Quick Link
                  </button>
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  {quickLinks.map((ql, idx) => (
                    <div key={idx} style={{ display: "grid", gridTemplateColumns: "1fr 1fr auto", gap: 8, alignItems: "center" }}>
                      <input
                        type="text"
                        className="input"
                        value={ql.label || ""}
                        placeholder="Label"
                        onChange={(e) =>
                          setField(
                            "footer_quick_links",
                            quickLinks.map((it, i) => (i === idx ? { ...it, label: e.target.value } : it))
                          )
                        }
                      />
                      <input
                        type="text"
                        className="input"
                        value={ql.path || ""}
                        placeholder="/path/"
                        onChange={(e) =>
                          setField(
                            "footer_quick_links",
                            quickLinks.map((it, i) => (i === idx ? { ...it, path: e.target.value } : it))
                          )
                        }
                      />
                      <button
                        type="button"
                        className="btn btn-danger"
                        style={{ minHeight: 36, padding: "0 10px" }}
                        onClick={() => setField("footer_quick_links", quickLinks.filter((_, i) => i !== idx))}
                      >
                        &times;
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}

          <div style={{ display: "flex", gap: 12, paddingTop: 8 }}>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? "Saving..." : "Save Site Settings →"}
            </button>
          </div>
        </form>
      )}
    </>
  );
}
