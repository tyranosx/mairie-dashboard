// src/pages/LoginMairie.jsx
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { http } from "../api/http";

export default function LoginMairie() {
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const doLogin = async (e) => {
    e.preventDefault();
    setError("");

    const cleanEmail = email.trim();
    const cleanPassword = password.trim();

    if (!cleanEmail || !cleanPassword) {
      setError("Remplis Email et Mot de passe");
      return;
    }

    setLoading(true);
    try {
      const res = await http.post("/auth/login", {
        email: cleanEmail,
        password: cleanPassword,
      });

      const { token, user } = res.data || {};
      const role = user?.role;

      if (!token || !user) {
        setError("Réponse serveur invalide (token manquant)");
        setLoading(false);
        return;
      }

      // 🔒 mairie only
      if (String(role).toUpperCase() !== "MAIRIE") {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        setError("Accès réservé à la mairie.");
        setLoading(false);
        return;
      }

      // ✅ on sauvegarde comme SessionManager
      localStorage.setItem("token", token);
      localStorage.setItem("user", JSON.stringify(user));

      // petite UX: message de bienvenue (optionnel)
      // alert(`Connecté en tant que ${user.firstName ?? ""} ${user.lastName ?? ""}`);

      navigate("/dashboard", { replace: true });
    } catch (err) {
      const msg =
        err?.response?.data?.message ||
        (err?.response?.status === 401 ? "Email ou mot de passe invalide" : "") ||
        err.message ||
        "Erreur réseau";
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={styles.page}>
      <div style={styles.card}>
        <h1 style={styles.title}>Connexion mairie</h1>
        <p style={styles.subtitle}>EcoTri – Dashboard administrateur</p>

        {error ? <div style={styles.error}>{error}</div> : null}

        <form onSubmit={doLogin} style={styles.form}>
          <label style={styles.label}>
            Email
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="mairie@saintcloud.fr"
              autoComplete="email"
              style={styles.input}
              disabled={loading}
            />
          </label>

          <label style={styles.label}>
            Mot de passe
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              autoComplete="current-password"
              style={styles.input}
              disabled={loading}
            />
          </label>

          <button type="submit" style={styles.button} disabled={loading}>
            {loading ? "Connexion..." : "Se connecter"}
          </button>

          <div style={styles.links}>
            <button
              type="button"
              onClick={() => navigate("/forgot-password")}
              style={styles.linkBtn}
              disabled={loading}
            >
              Mot de passe oublié
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

const styles = {
  page: {
    minHeight: "100vh",
    display: "grid",
    placeItems: "center",
    padding: 16,
    background: "#60b45a",
  },
  card: {
    width: "100%",
    maxWidth: 420,
    background: "white",
    color: "#111827",            // ✅ IMPORTANT (texte sombre)
    borderRadius: 16,
    padding: 24,
    boxShadow: "0 10px 30px rgba(0,0,0,0.08)",
    border: "1px solid rgba(0,0,0,0.06)",
    textAlign: "left",           // ✅ plus clean pour un formulaire
  },
  title: { margin: 0, fontSize: 26, color: "#111827" },
  subtitle: { marginTop: 6, marginBottom: 18, opacity: 0.7, color: "#374151" },

  form: { display: "grid", gap: 12 },
  label: { display: "grid", gap: 6, fontSize: 14, color: "#111827" },

  input: {
    padding: "10px 12px",
    borderRadius: 10,
    border: "1px solid rgba(0,0,0,0.15)",
    outline: "none",
    fontSize: 14,
    background: "#ffffff",       // ✅ force fond blanc
    color: "#111827",            // ✅ force texte foncé
  },

  button: {
    marginTop: 6,
    padding: "10px 12px",
    borderRadius: 10,
    border: "none",
    background: "#111827",
    color: "white",
    fontSize: 15,
    cursor: "pointer",
  },
  links: { marginTop: 6, display: "flex", justifyContent: "flex-end" },
  linkBtn: {
    border: "none",
    background: "transparent",
    color: "#2563eb",
    cursor: "pointer",
    padding: 0,
    fontSize: 14,
  },
};

