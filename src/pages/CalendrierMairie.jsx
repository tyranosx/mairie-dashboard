// src/pages/CalendrierMairie.jsx
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { http } from "../api/http";

const VILLE = "Saint-Cloud";

const ALL_TYPES = [
  { code: "MENAGERES", label: "Poubelle verte (MENAGERES)" },
  { code: "RECYCLABLES", label: "Poubelle jaune (RECYCLABLES)" },
  { code: "VERRE", label: "Poubelle verre (VERRE)" },
  { code: "VEGETAUX", label: "Déchets verts (VEGETAUX)" },
  { code: "ENCOMBRANTS", label: "Encombrants (ENCOMBRANTS)" },
];

function pad2(n) {
  return String(n).padStart(2, "0");
}

// yyyy-mm-dd (input type=date)
function todayIso() {
  const d = new Date();
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

function displayFromIso(iso) {
  if (!iso || iso.length < 10) return "--/--/----";
  const [y, m, d] = iso.slice(0, 10).split("-");
  return `${d}/${m}/${y}`;
}

export default function CalendrierMairie() {
  const navigate = useNavigate();

  const [dateIso, setDateIso] = useState(todayIso()); // défaut : aujourd'hui
  const [typesForDay, setTypesForDay] = useState([]); // array of codes
  const [source, setSource] = useState(null); // "db" | "rules" (optionnel)
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  // UI modes
  const [mode, setMode] = useState("none"); // none | add | delete

  // add
  const availableToAdd = useMemo(() => {
    const set = new Set(typesForDay);
    return ALL_TYPES.filter((t) => !set.has(t.code));
  }, [typesForDay]);

  const [typeToAdd, setTypeToAdd] = useState("");

  // delete
  const [toDelete, setToDelete] = useState({}); // { MENAGERES: true/false, ... }

  const selectedDisplay = useMemo(() => displayFromIso(dateIso), [dateIso]);

  const loadDay = async (iso) => {
    if (!iso) return;
    setError("");
    setLoading(true);
    try {
      const res = await http.get("/calendar/day", {
        params: { ville: VILLE, date: iso },
      });

      const day = res.data || {};
      const types = Array.isArray(day.types) ? day.types : [];

      setTypesForDay(types);
      setSource(day.source || null);

      // reset add/delete states
      setTypeToAdd("");
      setToDelete({});
    } catch (err) {
      const msg =
        err?.response?.data?.message ||
        `Erreur récupération (${err?.response?.status ?? "?"})` ||
        err.message ||
        "Erreur réseau";
      setError(msg);
      setTypesForDay([]);
      setSource(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDay(dateIso);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dateIso]);

  const sendSetDay = async (newTypes, successMsg) => {
    setError("");
    setBusy(true);
    try {
      const res = await http.post("/calendar/set-day", {
        date: dateIso,
        ville: VILLE,
        types: newTypes,
      });

      const final = res.data || {};
      setTypesForDay(Array.isArray(final.types) ? final.types : newTypes);
      // petit feedback UX (si tu veux, tu peux faire un toast)
      // eslint-disable-next-line no-alert
      alert(successMsg);
      setMode("none");
    } catch (err) {
      const msg =
        err?.response?.data?.message ||
        `Erreur set-day (${err?.response?.status ?? "?"})` ||
        err.message ||
        "Erreur réseau";
      setError(msg);
    } finally {
      setBusy(false);
    }
  };

  const confirmAdd = async () => {
    if (!typeToAdd) {
      setError("Choisis un type de collecte à ajouter");
      return;
    }
    const set = new Set(typesForDay);
    set.add(typeToAdd);
    await sendSetDay(Array.from(set), `Collecte ajoutée le ${selectedDisplay}`);
  };

  const confirmDelete = async () => {
    const delCodes = Object.entries(toDelete)
      .filter(([, v]) => v === true)
      .map(([k]) => k);

    if (delCodes.length === 0) {
      setError("Sélectionne au moins une collecte à supprimer");
      return;
    }

    const set = new Set(typesForDay);
    delCodes.forEach((c) => set.delete(c));
    await sendSetDay(Array.from(set), `Collecte(s) mise(s) à jour le ${selectedDisplay}`);
  };

  const typeLabel = (code) => ALL_TYPES.find((t) => t.code === code)?.label || code;

  return (
    <div style={styles.page}>
      <header style={styles.header}>
        <div>
          <div style={styles.kicker}>EcoTri • Mairie</div>
          <h1 style={styles.title}>Calendrier des collectes</h1>
          <div style={styles.sub}>
            Ville : <b>{VILLE}</b> • Jour sélectionné : <b>{selectedDisplay}</b>
            {source ? (
              <span style={{ marginLeft: 8, opacity: 0.7 }}>
                (source : <b>{source}</b>)
              </span>
            ) : null}
          </div>
        </div>

        <div style={styles.headerActions}>
          <button onClick={() => navigate("/dashboard")} style={styles.secondaryBtn}>
            ← Dashboard
          </button>
          <button onClick={() => loadDay(dateIso)} style={styles.secondaryBtn} disabled={loading || busy}>
            Rafraîchir
          </button>
        </div>
      </header>

      <main style={styles.card}>
        {error ? <div style={styles.error}>{error}</div> : null}

        <div style={styles.row}>
          <div style={styles.block}>
            <div style={styles.blockTitle}>Choisir une date</div>
            <input
              type="date"
              value={dateIso}
              onChange={(e) => {
                setMode("none");
                setDateIso(e.target.value);
              }}
              style={styles.dateInput}
              disabled={loading || busy}
            />
            <div style={styles.mutedSmall}>
              Astuce : tu peux naviguer jour par jour avec les flèches du navigateur.
            </div>
          </div>

          <div style={styles.block}>
            <div style={styles.blockTitle}>Collectes prévues</div>
            {loading ? (
              <div style={styles.center}>Chargement…</div>
            ) : typesForDay.length === 0 ? (
              <div style={styles.centerMuted}>Aucune collecte prévue (liste vide)</div>
            ) : (
              <div style={styles.chips}>
                {typesForDay.map((t) => (
                  <span key={t} style={styles.chip}>
                    {typeLabel(t)}
                  </span>
                ))}
              </div>
            )}

            <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 12 }}>
              <button
                onClick={() => {
                  setError("");
                  setMode("add");
                  setTypeToAdd("");
                }}
                style={styles.primaryBtn}
                disabled={loading || busy || availableToAdd.length === 0}
              >
                Ajouter une collecte
              </button>
              <button
                onClick={() => {
                  setError("");
                  setMode("delete");
                  setToDelete({});
                }}
                style={styles.dangerOutlineBtn}
                disabled={loading || busy || typesForDay.length === 0}
              >
                Supprimer une collecte
              </button>
            </div>

            {availableToAdd.length === 0 && !loading ? (
              <div style={styles.mutedSmall}>Toutes les collectes possibles sont déjà prévues ce jour-là.</div>
            ) : null}
          </div>
        </div>

        {/* ===== Formulaire ajout ===== */}
        {mode === "add" ? (
          <div style={styles.formCard}>
            <div style={styles.formTitle}>Ajouter une collecte le {selectedDisplay}</div>

            <div style={styles.formRow}>
              <select
                value={typeToAdd}
                onChange={(e) => setTypeToAdd(e.target.value)}
                style={styles.select}
                disabled={busy || availableToAdd.length === 0}
              >
                <option value="">— Choisir un type —</option>
                {availableToAdd.map((t) => (
                  <option key={t.code} value={t.code}>
                    {t.label}
                  </option>
                ))}
              </select>

              <div style={{ display: "flex", gap: 10 }}>
                <button onClick={confirmAdd} style={styles.primaryBtn} disabled={busy || !typeToAdd}>
                  {busy ? "Envoi…" : "Confirmer"}
                </button>
                <button onClick={() => setMode("none")} style={styles.secondaryBtn} disabled={busy}>
                  Annuler
                </button>
              </div>
            </div>
          </div>
        ) : null}

        {/* ===== Formulaire suppression ===== */}
        {mode === "delete" ? (
          <div style={styles.formCard}>
            <div style={styles.formTitle}>Collectes prévues le {selectedDisplay}</div>

            <div style={styles.checkGrid}>
              {ALL_TYPES.map((t) => {
                const visible = typesForDay.includes(t.code);
                if (!visible) return null;

                const checked = Boolean(toDelete[t.code]);
                return (
                  <label key={t.code} style={styles.checkItem}>
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={(e) =>
                        setToDelete((prev) => ({ ...prev, [t.code]: e.target.checked }))
                      }
                      disabled={busy}
                    />
                    <span>{t.label}</span>
                  </label>
                );
              })}
            </div>

            <div style={{ display: "flex", gap: 10, marginTop: 12 }}>
              <button onClick={confirmDelete} style={styles.dangerBtn} disabled={busy}>
                {busy ? "Envoi…" : "Confirmer suppression"}
              </button>
              <button onClick={() => setMode("none")} style={styles.secondaryBtn} disabled={busy}>
                Annuler
              </button>
            </div>
          </div>
        ) : null}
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

  row: {
    display: "grid",
    gridTemplateColumns: "1fr 2fr",
    gap: 16,
  },

  block: {
    border: "1px solid rgba(0,0,0,0.06)",
    borderRadius: 14,
    padding: 14,
    background: "rgba(17,24,39,0.02)",
  },
  blockTitle: { fontSize: 14, fontWeight: 700, marginBottom: 10 },
  dateInput: {
    width: "100%",
    padding: "10px 12px",
    borderRadius: 10,
    border: "1px solid rgba(0,0,0,0.15)",
    fontSize: 14,
  },

  chips: { display: "flex", flexWrap: "wrap", gap: 8 },
  chip: {
    display: "inline-block",
    padding: "6px 10px",
    borderRadius: 999,
    background: "rgba(17,24,39,0.06)",
    border: "1px solid rgba(17,24,39,0.10)",
    fontSize: 12,
  },

  primaryBtn: {
    border: "none",
    background: "#111827",
    color: "white",
    padding: "10px 12px",
    borderRadius: 12,
    cursor: "pointer",
    fontSize: 14,
  },

  dangerBtn: {
    border: "none",
    background: "#dc2626",
    color: "white",
    padding: "10px 12px",
    borderRadius: 12,
    cursor: "pointer",
    fontSize: 14,
  },

  dangerOutlineBtn: {
    border: "1px solid rgba(220,38,38,0.35)",
    background: "white",
    color: "#dc2626",
    padding: "10px 12px",
    borderRadius: 12,
    cursor: "pointer",
    fontSize: 14,
  },

  formCard: {
    marginTop: 16,
    border: "1px solid rgba(0,0,0,0.06)",
    borderRadius: 14,
    padding: 14,
  },

  formTitle: { fontSize: 15, fontWeight: 800, marginBottom: 10 },

  formRow: {
    display: "flex",
    gap: 12,
    alignItems: "center",
    justifyContent: "space-between",
    flexWrap: "wrap",
  },

  select: {
    minWidth: 320,
    padding: "10px 12px",
    borderRadius: 10,
    border: "1px solid rgba(0,0,0,0.15)",
    fontSize: 14,
  },

  checkGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(2, minmax(240px, 1fr))",
    gap: 10,
    marginTop: 6,
  },
  checkItem: {
    display: "flex",
    alignItems: "center",
    gap: 10,
    padding: 10,
    borderRadius: 12,
    border: "1px solid rgba(0,0,0,0.06)",
    background: "rgba(17,24,39,0.02)",
    fontSize: 14,
  },

  center: { padding: 10, textAlign: "left", fontSize: 14 },
  centerMuted: { padding: 10, opacity: 0.7 },
  mutedSmall: { marginTop: 8, fontSize: 12, opacity: 0.65 },

  // Responsive quick
  "@media": {},
};
