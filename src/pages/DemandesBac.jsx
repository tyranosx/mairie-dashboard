// src/pages/DemandesBac.jsx
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { http } from "../api/http";

function normalizeStatut(s) {
  return String(s || "")
    .trim()
    .replace(/\s+/g, "_")
    .toUpperCase();
}

export default function DemandesBac() {
  const navigate = useNavigate();

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null); // id en cours d'update
  const [error, setError] = useState("");

  const demandesEnAttente = useMemo(() => {
    return items.filter((d) => normalizeStatut(d.statut) === "EN_ATTENTE");
  }, [items]);

  const load = async () => {
    setError("");
    setLoading(true);
    try {
      const res = await http.get("/demandes-bac");
      setItems(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      const msg =
        err?.response?.data?.message ||
        `Erreur récupération (${err?.response?.status ?? "?"})` ||
        err.message ||
        "Erreur réseau";
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const updateStatut = async (demande, nouveauStatut) => {
    if (!demande?.id) return;
    setError("");
    setBusyId(demande.id);

    try {
      await http.patch(`/demandes-bac/${demande.id}`, { statut: nouveauStatut });

      // ✅ retire de la liste locale
      setItems((prev) => prev.filter((x) => x.id !== demande.id));
    } catch (err) {
      const msg =
        err?.response?.data?.message ||
        `Erreur mise à jour (${err?.response?.status ?? "?"})` ||
        err.message ||
        "Erreur réseau";
      setError(msg);

      // fallback : reload si besoin
      // await load();
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div style={styles.page}>
      <header style={styles.header}>
        <div>
          <div style={styles.kicker}>EcoTri • Mairie</div>
          <h1 style={styles.title}>Demandes de bacs</h1>
          <div style={styles.sub}>Gestion des demandes en attente</div>
        </div>

        <div style={styles.headerActions}>
          <button onClick={() => navigate("/dashboard")} style={styles.secondaryBtn}>
            ← Dashboard
          </button>
          <button onClick={load} style={styles.secondaryBtn} disabled={loading}>
            Rafraîchir
          </button>
        </div>
      </header>

      <main style={styles.card}>
        {error ? <div style={styles.error}>{error}</div> : null}

        {loading ? (
          <div style={styles.center}>Chargement…</div>
        ) : demandesEnAttente.length === 0 ? (
          <div style={styles.centerMuted}>Aucune demande en attente</div>
        ) : (
          <div style={styles.tableWrap}>
            <table style={styles.table}>
              <thead>
                <tr>
                  <th style={styles.th}>Type</th>
                  <th style={styles.th}>Raison</th>
                  <th style={styles.th}>Adresse</th>
                  <th style={styles.th}>Commentaire</th>
                  <th style={styles.th}>Statut</th>
                  <th style={{ ...styles.th, textAlign: "right" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {demandesEnAttente.map((d) => {
                  const isBusy = busyId === d.id;
                  return (
                    <tr key={d.id} style={styles.tr}>
                      <td style={styles.td}>{d.typeBac ?? "-"}</td>
                      <td style={styles.td}>{d.raison ?? "-"}</td>
                      <td style={styles.td}>{d.adresse ?? "-"}</td>
                      <td style={styles.td}>
                        {d.commentaire ? String(d.commentaire) : "Aucun"}
                      </td>
                      <td style={styles.td}>
                        <span style={styles.badge}>{d.statut}</span>
                      </td>
                      <td style={{ ...styles.td, textAlign: "right" }}>
                        <button
                          onClick={() => updateStatut(d, "ACCEPTEE")}
                          style={styles.acceptBtn}
                          disabled={isBusy}
                        >
                          {isBusy ? "…" : "Accepter"}
                        </button>
                        <button
                          onClick={() => updateStatut(d, "REFUSEE")}
                          style={styles.refuseBtn}
                          disabled={isBusy}
                        >
                          {isBusy ? "…" : "Refuser"}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            <div style={styles.hint}>
              Astuce : après “Accepter/Refuser”, la demande disparaît (comme sur Android).
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

const styles = {
  page: { minHeight: "100vh", background: "#60b45a", padding: 20 },
  header: {
    maxWidth: 1200,
    margin: "0 auto",
    background: "white",
    borderRadius: 16,
    padding: 20,
    border: "1px solid rgba(0,0,0,0.06)",
    boxShadow: "0 10px 30px rgba(0,0,0,0.06)",
    display: "flex",
    justifyContent: "space-between",
    gap: 16,
    alignItems: "flex-start",
  },
  kicker: { fontSize: 12, letterSpacing: 0.6, textTransform: "uppercase", opacity: 0.6 },
  title: { margin: "6px 0 6px 0", fontSize: 28 },
  sub: { opacity: 0.75, fontSize: 14 },
  headerActions: { display: "flex", gap: 10, flexWrap: "wrap" },
  secondaryBtn: {
    border: "1px solid rgba(0,0,0,0.12)",
    background: "white",
    padding: "10px 12px",
    borderRadius: 12,
    cursor: "pointer",
    fontSize: 14,
  },

  card: {
    maxWidth: 1200,
    margin: "18px auto 0 auto",
    background: "white",
    borderRadius: 16,
    padding: 18,
    border: "1px solid rgba(0,0,0,0.06)",
    boxShadow: "0 10px 30px rgba(0,0,0,0.06)",
  },

  error: {
    background: "#ffecec",
    border: "1px solid #ffb3b3",
    color: "#a40000",
    padding: 10,
    borderRadius: 10,
    marginBottom: 12,
    fontSize: 14,
  },

  center: { padding: 22, textAlign: "center", fontSize: 16 },
  centerMuted: { padding: 22, textAlign: "center", opacity: 0.7 },

  tableWrap: { overflowX: "auto" },
  table: { width: "100%", borderCollapse: "collapse", minWidth: 900 },
  th: {
    textAlign: "left",
    padding: "10px 10px",
    fontSize: 13,
    opacity: 0.7,
    borderBottom: "1px solid rgba(0,0,0,0.08)",
  },
  tr: { borderBottom: "1px solid rgba(0,0,0,0.06)" },
  td: { padding: "12px 10px", verticalAlign: "top", fontSize: 14 },

  badge: {
    display: "inline-block",
    padding: "4px 10px",
    borderRadius: 999,
    background: "rgba(17,24,39,0.06)",
    border: "1px solid rgba(17,24,39,0.10)",
    fontSize: 12,
  },

  acceptBtn: {
    border: "none",
    background: "#16a34a",
    color: "white",
    padding: "8px 10px",
    borderRadius: 10,
    cursor: "pointer",
    fontSize: 13,
    marginRight: 8,
  },
  refuseBtn: {
    border: "none",
    background: "#dc2626",
    color: "white",
    padding: "8px 10px",
    borderRadius: 10,
    cursor: "pointer",
    fontSize: 13,
  },
  hint: { marginTop: 12, fontSize: 13, opacity: 0.65 },
};
