import React, { useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function ManageLayout({ children }) {
  const { loading, is_manager, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const activePath = location.pathname;

  useEffect(() => {
    if (!loading && !is_manager) {
      navigate("/login/", { replace: true });
    }
  }, [loading, is_manager, navigate]);

  const linkClass = (prefix, exact = false) => {
    const active = exact ? activePath === prefix || activePath === "/fest-manage" : activePath.startsWith(prefix);
    return `manage-nav-link${active ? " is-active" : ""}`;
  };

  const handleLogout = async () => {
    await logout();
    navigate("/");
  };

  if (loading || !is_manager) {
    return (
      <div className="container" style={{ padding: "64px 0" }}>
        <p className="t-label">Checking organizer session...</p>
      </div>
    );
  }

  return (
    <div className="container">
      <div className="manage-shell">
        <aside className="manage-sidebar" aria-label="Organizer navigation">
          <Link to="/fest-manage/" className={linkClass("/fest-manage/", true)}>
            Dashboard
          </Link>
          <Link to="/fest-manage/registrations/" className={linkClass("/fest-manage/registrations")}>
            Registrations
          </Link>
          <Link to="/fest-manage/contests/" className={linkClass("/fest-manage/contests")}>
            Segments &amp; Exams
          </Link>
          <Link to="/fest-manage/updates/" className={linkClass("/fest-manage/updates")}>
            Schedule &amp; Notices
          </Link>
          <Link to="/fest-manage/sponsors/" className={linkClass("/fest-manage/sponsors")}>
            Sponsors
          </Link>
          <Link to="/fest-manage/guests/" className={linkClass("/fest-manage/guests")}>
            Guests
          </Link>
          <Link to="/fest-manage/club-partners/" className={linkClass("/fest-manage/club-partners")}>
            Club Partners
          </Link>
          <Link to="/fest-manage/payment-infos/" className={linkClass("/fest-manage/payment-infos")}>
            Payment Infos
          </Link>
          <Link to="/fest-manage/support-infos/" className={linkClass("/fest-manage/support-infos")}>
            Support Info
          </Link>
          <Link to="/fest-manage/antiquities/" className={linkClass("/fest-manage/antiquities")}>
            Antiquity Archive
          </Link>
          <Link to="/fest-manage/settings/" className={linkClass("/fest-manage/settings")}>
            Site Settings
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="manage-nav-link"
            style={{ width: "100%", cursor: "pointer", color: "var(--flush)", border: "none", background: "transparent", textAlign: "left", marginTop: 8 }}
          >
            Sign out
          </button>
        </aside>

        <div className="manage-content">{children}</div>
      </div>
    </div>
  );
}
