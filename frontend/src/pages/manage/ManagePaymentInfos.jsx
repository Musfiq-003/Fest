import React, { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { apiDelete, apiGet } from "../../api";
import { useAuth } from "../../context/AuthContext";

export default function ManagePaymentInfos() {
  const { showFlash } = useAuth();
  const [paymentInfos, setPaymentInfos] = useState([]);

  const load = useCallback(() => {
    apiGet("/api/manage/payment-infos/")
      .then((res) => setPaymentInfos(res.payment_infos || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleDelete = async (id) => {
    await apiDelete(`/api/manage/payment-infos/${id}/`);
    showFlash("Payment account deleted.", "ok");
    load();
  };

  return (
    <>
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "flex-end", gap: 16, marginBottom: 24 }}>
        <h1 className="t-band">Payment Infos</h1>
        <Link to="/fest-manage/payment-infos/new/" className="btn btn-primary">
          Add Account &rarr;
        </Link>
      </div>

      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>Method</th>
              <th>Number</th>
              <th>Segments</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {paymentInfos.map((p) => (
              <tr key={p.id}>
                <td>
                  <strong>{p.method}</strong>
                  <div className="field-hint">{p.description}</div>
                </td>
                <td>
                  <strong>{p.number}</strong>
                </td>
                <td>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
                    {(p.segments || []).map((seg, i) => (
                      <span key={i} className="flag flag-band">
                        {seg}
                      </span>
                    ))}
                  </div>
                </td>
                <td>
                  <span className={`flag ${p.is_active ? "flag-ok" : "flag-black"}`}>{p.is_active ? "Active" : "Hidden"}</span>
                </td>
                <td>
                  <div style={{ display: "flex", gap: 8 }}>
                    <Link to={`/fest-manage/payment-infos/${p.id}/edit/`} className="flag flag-band">
                      Edit
                    </Link>
                    <button
                      type="button"
                      onClick={() => handleDelete(p.id)}
                      className="btn btn-danger"
                      style={{ minHeight: 36, padding: "0 10px" }}
                    >
                      Delete
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
