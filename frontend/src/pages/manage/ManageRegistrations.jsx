import React, { useCallback, useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { apiGet, apiPost } from "../../api";
import { useAuth } from "../../context/AuthContext";

export default function ManageRegistrations() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { showFlash } = useAuth();

  const qParam = searchParams.get("q") || "";
  const contestParam = searchParams.get("contest") || "";
  const statusParam = searchParams.get("status") || "";
  const pageParam = searchParams.get("page") || "1";

  const [q, setQ] = useState(qParam);
  const [contest, setContest] = useState(contestParam);
  const [status, setStatus] = useState(statusParam);
  const [data, setData] = useState(null);

  const load = useCallback(() => {
    const qs = new URLSearchParams();
    if (qParam) qs.set("q", qParam);
    if (contestParam) qs.set("contest", contestParam);
    if (statusParam) qs.set("status", statusParam);
    if (pageParam) qs.set("page", pageParam);
    apiGet(`/api/manage/registrations/?${qs.toString()}`)
      .then((res) => setData(res))
      .catch(() => {});
  }, [qParam, contestParam, statusParam, pageParam]);

  useEffect(() => {
    setQ(qParam);
    setContest(contestParam);
    setStatus(statusParam);
    load();
  }, [qParam, contestParam, statusParam, pageParam, load]);

  const handleFilter = (e) => {
    e.preventDefault();
    const next = {};
    if (q.trim()) next.q = q.trim();
    if (contest) next.contest = contest;
    if (status) next.status = status;
    setSearchParams(next);
  };

  const handleVerify = async (regId) => {
    try {
      const res = await apiPost(`/api/manage/registrations/${regId}/status/`, { action: "verify" });
      showFlash(res.message || "Verified.", "ok");
      load();
    } catch (err) {
      showFlash(err.message || "Failed to verify.", "error");
    }
  };

  const csvUrl = `/api/manage/registrations/?export=csv&q=${encodeURIComponent(qParam)}&contest=${encodeURIComponent(
    contestParam
  )}&status=${encodeURIComponent(statusParam)}`;

  return (
    <>
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "flex-end", justifyContent: "space-between", gap: 16, marginBottom: 20 }}>
        <div>
          <h1 className="t-band">Registrations</h1>
          <p className="t-body t-muted">{data?.total_count ?? 0} record(s)</p>
        </div>
        <a href={csvUrl} className="btn btn-primary">
          Export CSV &rarr;
        </a>
      </div>

      <form onSubmit={handleFilter} className="poster-card" style={{ marginBottom: 20, padding: 16 }}>
        <div className="form-grid" style={{ gridTemplateColumns: "repeat(auto-fit,minmax(170px,1fr))", gap: 10 }}>
          <input
            type="text"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            className="input"
            placeholder="Search code, team, TXN..."
          />
          <select value={contest} onChange={(e) => setContest(e.target.value)} className="select">
            <option value="">All Segments</option>
            {(data?.contests || []).map((c) => (
              <option key={c.id} value={String(c.id)}>
                {c.title}
              </option>
            ))}
          </select>
          <select value={status} onChange={(e) => setStatus(e.target.value)} className="select">
            <option value="">All Statuses</option>
            {["pending", "payment_checking", "verified", "rejected"].map((st) => (
              <option key={st} value={st}>
                {st.replace(/_/g, " ")}
              </option>
            ))}
          </select>
          <button type="submit" className="btn btn-hoarding">
            Filter
          </button>
        </div>
      </form>

      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>Code</th>
              <th>Team &amp; Leader</th>
              <th>Segment</th>
              <th>Payment</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {(data?.registrations || []).length > 0 ? (
              data.registrations.map((r) => (
                <tr key={r.id}>
                  <td>
                    <Link to={`/fest-manage/registrations/${r.id}/`} style={{ fontWeight: 700, textDecoration: "underline" }}>
                      {r.tracking_code}
                    </Link>
                  </td>
                  <td>
                    <strong>{r.team_name}</strong>
                    <div className="field-hint">
                      {r.leader_name} · {r.institution}
                    </div>
                  </td>
                  <td>{r.contest_title}</td>
                  <td>
                    {String(r.payment_method || "").toUpperCase()} · ৳{r.fee_amount}
                    {r.transaction_id ? ` (${r.transaction_id})` : ""}
                  </td>
                  <td>
                    <span
                      className={`flag ${
                        r.status === "verified" ? "flag-ok" : r.status === "rejected" ? "flag-red" : "flag-yellow"
                      }`}
                    >
                      {String(r.status || "").replace(/_/g, " ")}
                    </span>
                  </td>
                  <td>
                    <div style={{ display: "flex", gap: 6 }}>
                      <Link to={`/fest-manage/registrations/${r.id}/`} className="flag flag-band">
                        View
                      </Link>
                      <button
                        type="button"
                        onClick={() => handleVerify(r.id)}
                        className="flag flag-ok"
                        style={{ border: "none", cursor: "pointer" }}
                      >
                        Verify
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={6} className="t-muted" style={{ textAlign: "center", padding: 28 }}>
                  No registrations found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {data && data.total_pages > 1 && (
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 20 }}>
          {Array.from({ length: data.total_pages }, (_, i) => i + 1).map((p) => (
            <button
              key={p}
              type="button"
              className={`filter-chip${p === data.page ? " is-active" : ""}`}
              onClick={() => {
                const next = {};
                if (qParam) next.q = qParam;
                if (contestParam) next.contest = contestParam;
                if (statusParam) next.status = statusParam;
                next.page = String(p);
                setSearchParams(next);
              }}
            >
              {p}
            </button>
          ))}
        </div>
      )}
    </>
  );
}
