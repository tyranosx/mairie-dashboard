// src/pages/AvisMairie.jsx
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { http } from "../api/http";

function fmtDate(iso) {
  if (!iso) return "-";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const yyyy = d.getFullYear();
  const hh = String(d.getHours()).padStart(2, "0");
  const min = String(d.getMinutes()).padStart(2, "0");
  return `${dd}/${mm}/${yyyy} ${hh}:${min}`;
}

function stars(n) {
  const x = Math.max(0, Math.min(5, parseInt(n, 10) || 0));
  return "★★★★★".slice(0, x) + "☆☆☆☆☆".slice(0, 5 - x);
}

export default function AvisMairie() {
  const navigate = useNavigate();

  const [decheteries, setDecheteries] = useState([]);
  const [selectedId, setSelectedId] = useState(null);

  const [avis, setAvis] = useState([]);
  const [loadingDech, setLoadingDech] = useState(true);
  const [loadingAvis, setLoadingAvis] = useState(false);
  const [busyDeleteId, setBusyDeleteId] = useState(null);

  const [error, setError] = useState("");

  const selectedDecheterie = useMemo(() => {
    return decheteries.find((d) => d.id === selectedId) || null;
  }, [decheteries, selectedId]);

  const loadDecheteries = async () => {
    setError("");
    setLoadingDech(true);
    try {
      const res = await http.get("/decheteries");
      const list = Array.isArray(res.data) ? res.data : [];
      setDecheteries(list);

      // auto-select first
      if (list.length > 0) setSelectedId((prev) => prev ?? list[0].id);
    } catch (err) {
      const msg =
        err?.response?.data?.message ||
        `Erreur récupération déchèteries (${err?.response?.status ?? "?"})` ||
        err.message ||
        "Erreur réseau";
      setError(msg);
      setDecheteries([]);
    } finally {
      setLoadingDech(false);
    }
  };

  const loadAvis = async (decheterieId) => {
    if (!decheterieId) return;
    setError("");
    setLoadingAvis(true);
    try {
      const res = await http.get(`/decheteries/${decheterieId}/avis`);
      setAvis(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      const msg =
        err?.response?.data?.message ||
        `Erreur récupération avis (${err?.response?.status ?? "?"})` ||
        err.message ||
        "Erreur réseau";
      setError(msg);
      setAvis([]);
    } finally {
      setLoadingAvis(false);
    }
  };

  useEffect(() => {
    loadDecheteries();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (selectedId != null) loadAvis(selectedId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId]);

  const deleteAvis = async (avisItem) => {
    if (!selectedId || !avisItem?.id) return;

    const ok = window.confirm("Supprimer cet avis ? Cette action est irréversible.");
    if (!ok) return;

    setError("");
    setBusyDeleteId(avisItem.id);
    try {
      await http.delete(`/decheteries/${selectedId}/avis/${avisItem.id}`);

      // ✅ retire localement
      setAvis((prev) => prev.filter((a) => a.id !== avisItem.id));
    } catch (err) {
      const msg =
        err?.response?.data?.message ||
        `Erreur suppression (${err?.response?.status ?? "?"})` ||
        err.message ||
        "Erreur réseau";
      setError(msg);
    } finally {
      setBusyDeleteId(null);
    }
  };

  return (
    <div style={styles.page}>
      <header style={styles.header}>
        <div>
          <div style={styles.kicker}>EcoTri • Mairie</div>
          <h1 style={styles.title}>Gestion des avis déchèteries</h1>
          <div style={styles.sub}>
            Modération : consulter et supprimer des avis.
          </div>
        </div>

        <div style={styles.headerActions}>
          <button onClick={() => navigate("/dashboard")} style={styles.secondaryBtn}>
            ← Dashboard
          </button>
          <button
            onClick={() => {
              loadDecheteries();
              if (selectedId) loadAvis(selectedId);
            }}
            style={styles.secondaryBtn}
            disabled={loadingDech || loadingAvis || busyDeleteId != null}
          >
            Rafraîchir
          </button>
        </div>
      </header>

      <main style={styles.shell}>
        {error ? <div style={styles.error}>{error}</div> : null}

        <div style={styles.columns}>
          {/* LEFT: list decheteries */}
          <aside style={styles.left}>
            <div style={styles.panelTitle}>Déchèteries</div>

            {loadingDech ? (
              <div style={styles.centerMuted}>Chargement…</div>
            ) : decheteries.length === 0 ? (
              <div style={styles.centerMuted}>Aucune déchèterie</div>
            ) : (
              <div style={styles.list}>
                {decheteries.map((d) => {
                  const active = d.id === selectedId;
                  return (
                    <button
                      key={d.id}
                      onClick={() => setSelectedId(d.id)}
                      style={{
                        ...styles.listItem,
                        ...(active ? styles.listItemActive : null),
                      }}
                    >
                      <div style={styles.listItemTitle}>{d.nom || `Déchèterie #${d.id}`}</div>
                      <div style={styles.listItemSub}>{d.adresse || "-"}</div>
                    </button>
                  );
                })}
              </div>
            )}
          </aside>

          {/* RIGHT: avis */}
          <section style={styles.right}>
            <div style={styles.panelTop}>
              <div>
                <div style={styles.panelTitle}>Avis</div>
                <div style={styles.mutedSmall}>
                  {selectedDecheterie
                    ? `${selectedDecheterie.nom || "Déchèterie"} • ${selectedDecheterie.adresse || ""}`
                    : "Sélectionne une déchèterie"}
                </div>
              </div>

              <div style={styles.countBadge}>
                {loadingAvis ? "…" : `${avis.length} avis`}
              </div>
            </div>

            {loadingAvis ? (
              <div style={styles.center}>Chargement des avis…</div>
            ) : !selectedId ? (
              <div style={styles.centerMuted}>Sélectionne une déchèterie</div>
            ) : avis.length === 0 ? (
              <div style={styles.centerMuted}>Aucun avis pour cette déchèterie</div>
            ) : (
              <div style={styles.cards}>
                {avis.map((a) => {
                  const busy = busyDeleteId === a.id;
                  return (
                    <div key={a.id} style={styles.avisCard}>
                      <div style={styles.avisTop}>
                        <div style={{ display: "grid", gap: 2 }}>
                          <div style={styles.avisTitle}>
                            {a.auteur || "Anonyme"} •{" "}
                            <span style={styles.stars}>{stars(a.note)}</span>{" "}
                            <span style={styles.note}>({a.note}/5)</span>
                          </div>
                          <div style={styles.avisMeta}>
                            {fmtDate(a.createdAt)}
                          </div>
                        </div>

                        <button
                          onClick={() => deleteAvis(a)}
                          style={styles.deleteBtn}
                          disabled={busyDeleteId != null}
                          title="Supprimer l'avis"
                        >
                          {busy ? "Suppression…" : "Supprimer"}
                        </button>
                      </div>

                      <div style={styles.avisBody}>
                        {a.commentaire ? String(a.commentaire) : "(Pas de commentaire)"}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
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

  shell: { maxWidth: 1200, margin: "18px auto 0 auto" },

  error: {
    background: "#ffecec",
    border: "1px solid #ffb3b3",
    color: "#a40000",
    padding: 10,
    borderRadius: 10,
    marginBottom: 12,
    fontSize: 14,
  },

  columns: {
    display: "grid",
    gridTemplateColumns: "380px 1fr",
    gap: 16,
    alignItems: "start",
  },

  left: {
    background: "white",
    borderRadius: 16,
    padding: 14,
    border: "1px solid rgba(0,0,0,0.06)",
    boxShadow: "0 10px 30px rgba(0,0,0,0.06)",
    minHeight: 520,
  },

  right: {
    background: "white",
    borderRadius: 16,
    padding: 14,
    border: "1px solid rgba(0,0,0,0.06)",
    boxShadow: "0 10px 30px rgba(0,0,0,0.06)",
    minHeight: 520,
  },

  panelTop: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 12,
    marginBottom: 12,
  },

  panelTitle: { fontSize: 15, fontWeight: 800, marginBottom: 10 },
  mutedSmall: { fontSize: 12, opacity: 0.65 },

  countBadge: {
    padding: "6px 10px",
    borderRadius: 999,
    background: "rgba(17,24,39,0.06)",
    border: "1px solid rgba(17,24,39,0.10)",
    fontSize: 12,
    whiteSpace: "nowrap",
  },

  list: { display: "grid", gap: 10 },
  listItem: {
    textAlign: "left",
    border: "1px solid rgba(0,0,0,0.08)",
    background: "white",
    padding: 12,
    borderRadius: 14,
    cursor: "pointer",
  },
  listItemActive: {
    border: "1px solid rgba(37,99,235,0.45)",
    boxShadow: "0 0 0 3px rgba(37,99,235,0.12)",
  },
  listItemTitle: { fontSize: 14, fontWeight: 800 },
  listItemSub: { fontSize: 12, opacity: 0.7, marginTop: 4 },

  cards: { display: "grid", gap: 10 },
  avisCard: {
    border: "1px solid rgba(0,0,0,0.08)",
    borderRadius: 14,
    padding: 12,
    background: "white",
  },
  avisTop: { display: "flex", justifyContent: "space-between", gap: 12, alignItems: "start" },
  avisTitle: { fontSize: 14, fontWeight: 800 },
  avisMeta: { fontSize: 12, opacity: 0.7 },
  stars: { letterSpacing: 1, fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace" },
  note: { opacity: 0.7, fontWeight: 600 },

  avisBody: { marginTop: 10, fontSize: 14, lineHeight: 1.35, whiteSpace: "pre-wrap" },

  deleteBtn: {
    border: "none",
    background: "#dc2626",
    color: "white",
    padding: "8px 10px",
    borderRadius: 12,
    cursor: "pointer",
    fontSize: 13,
    whiteSpace: "nowrap",
  },

  center: { padding: 16, textAlign: "center", fontSize: 14 },
  centerMuted: { padding: 16, textAlign: "center", opacity: 0.7 },

  // Responsive quick
  "@media": {},
};
