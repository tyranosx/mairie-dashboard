// src/pages/DashboardMairie.jsx
import { useMemo } from "react";
import { useNavigate } from "react-router-dom";

export default function DashboardMairie() {
  const navigate = useNavigate();

  const user = useMemo(() => {
    try {
      return JSON.parse(localStorage.getItem("user") || "null");
    } catch {
      return null;
    }
  }, []);

  const fullName = `${user?.firstName ?? ""} ${user?.lastName ?? ""}`.trim() || "Mairie";

  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/login", { replace: true });
  };

  return (
    <div style={styles.page}>
      <header style={styles.header}>
        <div>
          <div style={styles.kicker}>EcoTri</div>
          <h1 style={styles.title}>Dashboard Mairie</h1>
          <div style={styles.sub}>
            Connecté : <b>{fullName}</b> • Rôle : <b>{user?.role ?? "?"}</b>
          </div>
        </div>

        <button onClick={logout} style={styles.logoutBtn}>
          Déconnexion
        </button>
      </header>

      <section style={styles.grid}>
        <Card
          title="Gestion des demandes de bacs"
          desc="Consulter les demandes en attente, accepter ou refuser, voir l’historique."
          cta="Ouvrir"
          onClick={() => navigate("/demandes-bac")}
        />
        <Card
          title="Gestion du calendrier des collectes"
          desc="Ajouter / supprimer des collectes par date (Saint-Cloud)."
          cta="Ouvrir"
          onClick={() => navigate("/calendrier")}
        />
        <Card
          title="Gestion des avis déchèteries"
          desc="Consulter et supprimer des avis (modération)."
          cta="Ouvrir"
          onClick={() => navigate("/avis")}
        />
      </section>

      <footer style={styles.footer}>
        <span style={{ opacity: 0.7 }}>
          © {new Date().getFullYear()} EcoTri — Interface mairie
        </span>
      </footer>
    </div>
  );
}

function Card({ title, desc, cta, onClick }) {
  return (
    <button type="button" onClick={onClick} style={styles.card} aria-label={title}>
      <div style={styles.cardTitle}>{title}</div>
      <div style={styles.cardDesc}>{desc}</div>
      <div style={styles.cardCta}>{cta} →</div>
    </button>
  );
}

const styles = {
  page: {
    minHeight: "100vh",
    background: "#60b45a",
    padding: 20,
  },
  header: {
    maxWidth: 1100,
    margin: "0 auto",
    background: "white",
    borderRadius: 16,
    padding: 20,
    border: "1px solid rgba(0,0,0,0.06)",
    boxShadow: "0 10px 30px rgba(0,0,0,0.06)",
    display: "flex",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 16,
  },
  kicker: {
    fontSize: 12,
    letterSpacing: 0.6,
    textTransform: "uppercase",
    opacity: 0.6,
  },
  title: { margin: "6px 0 6px 0", fontSize: 28 },
  sub: { opacity: 0.75, fontSize: 14 },
  logoutBtn: {
    border: "1px solid rgba(0,0,0,0.12)",
    background: "white",
    padding: "10px 12px",
    borderRadius: 12,
    cursor: "pointer",
    fontSize: 14,
  },
  grid: {
    maxWidth: 1100,
    margin: "18px auto 0 auto",
    display: "grid",
    gridTemplateColumns: "repeat(12, 1fr)",
    gap: 16,
  },
  card: {
    gridColumn: "span 4",
    textAlign: "left",
    background: "white",
    borderRadius: 16,
    padding: 18,
    border: "1px solid rgba(0,0,0,0.06)",
    boxShadow: "0 10px 30px rgba(0,0,0,0.06)",
    cursor: "pointer",
    display: "grid",
    gap: 10,
  },
  cardTitle: { fontSize: 18, fontWeight: 700 },
  cardDesc: { fontSize: 14, opacity: 0.75, lineHeight: 1.35 },
  cardCta: { marginTop: 4, fontSize: 14, fontWeight: 600 },
  footer: {
    maxWidth: 1100,
    margin: "18px auto 0 auto",
    padding: 10,
    textAlign: "center",
  },
};

// Responsive simple (si écran < 900px)
const media = window.matchMedia?.("(max-width: 900px)");
if (media?.matches) {
  styles.card.gridColumn = "span 12";
}
