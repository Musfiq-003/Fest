import React, { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Layout({ children, pageTitle }) {
  const { is_manager, is_participant, footer_segments, footer_sponsors, flash, clearFlash, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const activePath = location.pathname;

  useEffect(() => {
    if (pageTitle) {
      document.title = pageTitle;
    } else {
      document.title = "Dr. M I Patwari National Fest - 2027";
    }
  }, [pageTitle]);

  useEffect(() => {
    setMenuOpen(false);
    window.scrollTo({ top: 0, behavior: "auto" });
  }, [activePath]);

  useEffect(() => {
    document.body.style.overflow = menuOpen ? "hidden" : "";
    const onKeyDown = (e) => {
      if (e.key === "Escape" && menuOpen) {
        setMenuOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [menuOpen]);

  const handleSignOut = async (e) => {
    e.preventDefault();
    await logout();
    navigate("/");
  };

  const navClass = (prefix, exact = false) => {
    const active = exact ? activePath === prefix : activePath.startsWith(prefix);
    return `nav-ticket-link${active ? " is-active" : ""}`;
  };

  const mobileNavClass = (prefix, exact = false) => {
    const active = exact ? activePath === prefix : activePath.startsWith(prefix);
    return `full-menu-link${active ? " is-active" : ""}`;
  };

  const alertCls =
    flash?.level === "error" ? "alert-err" : flash?.level === "warning" ? "alert-warn" : "alert-ok";

  return (
    <>
      <a className="skip-link" href="#mainContent">
        Skip to content
      </a>

      <header className="site-header">
        <div className="container header-bar">
          <Link to="/" className="wordmark" aria-label="Dr. M I Patwari National Fest - 2027 Home">
            <img
              src="/static/images/fest-logo-2027.png"
              alt="Dr. M I Patwari National Fest - 2027"
              className="wordmark-logo"
            />
          </Link>

          <nav className="nav-tickets" aria-label="Primary navigation">
            <Link to="/" className={navClass("/", true)}>
              Home
            </Link>
            <Link to="/contests/" className={navClass("/contests")}>
              Segments
            </Link>
            <Link to="/schedule/" className={navClass("/schedule")}>
              Schedule
            </Link>
            <Link to="/antiquity/" className={navClass("/antiquity")}>
              Antiquity
            </Link>
            <Link to="/track/" className={navClass("/track")}>
              Track
            </Link>
            <Link to="/support/" className={navClass("/support")}>
              Support
            </Link>
          </nav>

          <div className="header-right">
            {is_manager ? (
              <Link to="/fest-manage/" className="btn btn-hoarding">
                Sign in
              </Link>
            ) : is_participant ? (
              <Link to="/portal/" className="btn btn-hoarding">
                Portal
              </Link>
            ) : (
              <>
                <Link to="/login/" className="btn btn-outline">
                  Sign in
                </Link>
                <Link to="/register/" className="btn btn-primary">
                  Register &rarr;
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            id="menuToggleBtn"
            className="menu-toggle-btn"
            aria-expanded={menuOpen}
            aria-controls="fullMenu"
            aria-label="Open menu"
            onClick={() => setMenuOpen(true)}
          >
            Menu
          </button>
        </div>
      </header>

      <div
        id="fullMenu"
        className={`full-menu on-dark${menuOpen ? " is-open" : ""}`}
        aria-hidden={!menuOpen}
        role="dialog"
        aria-modal="true"
        aria-label="Site navigation"
      >
        <div className="full-menu-top">
          <span className="wordmark-main" style={{ color: "var(--paint)" }}>
            DMIPF '27
          </span>
          <button
            type="button"
            id="fullMenuClose"
            className="menu-toggle-btn"
            style={{ background: "var(--seat)" }}
            aria-label="Close menu"
            onClick={() => setMenuOpen(false)}
          >
            Close
          </button>
        </div>

        <nav className="full-menu-links" aria-label="Mobile navigation">
          <Link to="/" className={mobileNavClass("/", true)}>
            Home
          </Link>
          <Link to="/contests/" className={mobileNavClass("/contests")}>
            Segments
          </Link>
          <Link to="/register/" className={mobileNavClass("/register")}>
            Register Team
          </Link>
          <Link to="/track/" className={mobileNavClass("/track")}>
            Track Code
          </Link>
          <Link to="/schedule/" className={mobileNavClass("/schedule")}>
            Schedule &amp; Notices
          </Link>
          <Link to="/antiquity/" className={mobileNavClass("/antiquity")}>
            Antiquity
          </Link>
          <Link to="/club-partner/" className={mobileNavClass("/club-partner")}>
            Club Partner
          </Link>
          <Link to="/support/" className={mobileNavClass("/support")}>
            Support
          </Link>
          <Link to="/data-protection/" className={mobileNavClass("/data-protection")}>
            Data Protection
          </Link>
        </nav>

        <div style={{ marginTop: "auto", paddingTop: 24, display: "flex", flexDirection: "column", gap: 10 }}>
          {is_manager ? (
            <>
              <Link to="/fest-manage/" className="btn btn-primary" style={{ width: "100%" }}>
                Organizer Management &rarr;
              </Link>
              <a href="#logout" onClick={handleSignOut} className="btn btn-outline-light" style={{ width: "100%" }}>
                Sign out
              </a>
            </>
          ) : is_participant ? (
            <>
              <Link to="/portal/" className="btn btn-primary" style={{ width: "100%" }}>
                Participant Portal &rarr;
              </Link>
              <a href="#logout" onClick={handleSignOut} className="btn btn-outline-light" style={{ width: "100%" }}>
                Sign out
              </a>
            </>
          ) : (
            <>
              <Link to="/register/" className="btn btn-primary" style={{ width: "100%" }}>
                Register Team &rarr;
              </Link>
              <Link to="/login/" className="btn btn-outline-light" style={{ width: "100%" }}>
                Sign in
              </Link>
            </>
          )}
        </div>
      </div>

      <main id="mainContent" style={{ flex: 1 }}>
        {flash && (
          <div className="container" style={{ paddingTop: 16 }}>
            <div className={`alert ${alertCls}`} role="status" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
              <strong>{flash.text}</strong>
              <button
                type="button"
                onClick={clearFlash}
                style={{ background: "none", border: 0, cursor: "pointer", fontWeight: 700, fontSize: 16, color: "inherit" }}
                aria-label="Dismiss notification"
              >
                &times;
              </button>
            </div>
          </div>
        )}

        {children}
      </main>

      <footer className="site-footer on-dark">
        <div className="container">
          <div className="footer-grid">
            <div>
              <div className="footer-brand-row">
                <img
                  src="/static/images/fest-logo-2027.png"
                  alt="Dr. M I Patwari National Fest 2027 Logo"
                  className="footer-brand-logo"
                  loading="lazy"
                />
                <div>
                  <strong className="footer-brand-title">Dr. M I Patwari National Fest - 2027</strong>
                  <span className="footer-brand-tagline">Let Infinity Be Your Limit</span>
                </div>
              </div>
              <p className="t-body footer-lead">
                Organized by Department of CSE and EEE, Dhaka International University. Bringing together algorithmic
                thinkers, builders, and innovators.
              </p>
              <div className="footer-hosted">
                <span className="footer-micro-label">Hosted By</span>
                <a
                  href="https://diu.ac/"
                  target="_blank"
                  rel="noopener"
                  className="footer-host-card"
                  aria-label="Dhaka International University"
                >
                  <img src="/static/images/diu-logo.png" alt="Dhaka International University" loading="lazy" />
                </a>
              </div>
            </div>

            <div>
              <h3 className="t-label footer-col-heading">Segments</h3>
              <div className="footer-seg-cols">
                <ul className="footer-links">
                  {(footer_segments[0] || []).map((seg) => (
                    <li key={seg.slug}>
                      <Link to={`/contests/${seg.slug}/`}>{seg.short_title}</Link>
                    </li>
                  ))}
                </ul>
                <ul className="footer-links">
                  {(footer_segments[1] || []).map((seg) => (
                    <li key={seg.slug}>
                      <Link to={`/contests/${seg.slug}/`}>{seg.short_title}</Link>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div>
              <h3 className="t-label footer-col-heading">Quick Links</h3>
              <ul className="footer-links">
                <li>
                  <Link to="/register/">Team Registration</Link>
                </li>
                <li>
                  <Link to="/track/">Track Registration Status</Link>
                </li>
                <li>
                  <Link to="/schedule/">Event Schedule</Link>
                </li>
                <li>
                  <Link to="/contests/">All Segments</Link>
                </li>
                <li>
                  <Link to="/club-partner/">Club Partner</Link>
                </li>
                <li>
                  <Link to="/support/">Support</Link>
                </li>
                <li>
                  <Link to="/data-protection/">Data Protection</Link>
                </li>
              </ul>
            </div>

            <div className="footer-partner-groups">
              {(footer_sponsors || []).map((grp) => (
                <div key={grp.title}>
                  <span className="footer-micro-label">{grp.title}</span>
                  <div className="footer-badge-row">
                    {(grp.items || []).map((sp) =>
                      sp.website ? (
                        <a
                          key={sp.id}
                          href={sp.website}
                          target="_blank"
                          rel="noopener"
                          className={`footer-logo-badge${grp.title.includes("Tech") ? " footer-logo-badge--wide" : ""}`}
                          title={sp.name}
                          aria-label={sp.name}
                        >
                          <img src={sp.logo} alt={sp.name} loading="lazy" />
                        </a>
                      ) : (
                        <span
                          key={sp.id}
                          className={`footer-logo-badge${grp.title.includes("Tech") ? " footer-logo-badge--wide" : ""}`}
                          title={sp.name}
                        >
                          <img src={sp.logo} alt={sp.name} loading="lazy" />
                        </span>
                      )
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="footer-bottom">
            <span>&copy; 2027 DIU Computer Programming Club &middot; Dhaka International University</span>
            <div className="footer-bottom-meta">
              <span>
                Developed by{" "}
                <a
                  href="https://www.bracelaboratory.com/"
                  target="_blank"
                  rel="noopener"
                  style={{ color: "var(--pass)", fontWeight: 700 }}
                >
                  Brace Laboratory
                </a>
              </span>
              {is_manager ? (
                <Link to="/fest-manage/" style={{ color: "var(--pass)" }}>
                  Organizer Portal
                </Link>
              ) : is_participant ? (
                <Link to="/portal/" style={{ color: "var(--pass)" }}>
                  Participant Portal
                </Link>
              ) : (
                <Link to="/login/" style={{ color: "var(--paint)" }}>
                  Sign in
                </Link>
              )}
            </div>
          </div>
        </div>
      </footer>
    </>
  );
}
