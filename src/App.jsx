// src/App.jsx
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import LoginMairie from "./pages/LoginMairie";
import DashboardMairie from "./pages/DashboardMairie";
import DemandesBac from "./pages/DemandesBac";
import CalendrierMairie from "./pages/CalendrierMairie";
import AvisMairie from "./pages/AvisMairie";

function Placeholder({ title }) {
  return <div style={{ padding: 24 }}>{title} (à coder)</div>;
}

function ProtectedMairie({ children }) {
  const token = localStorage.getItem("token");
  const user = JSON.parse(localStorage.getItem("user") || "null");
  if (!token || !user) return <Navigate to="/login" replace />;
  if (String(user.role).toUpperCase() !== "MAIRIE") return <Navigate to="/login" replace />;
  return children;
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginMairie />} />

        <Route
          path="/dashboard"
          element={
            <ProtectedMairie>
              <DashboardMairie />
            </ProtectedMairie>
          }
        />

        <Route
          path="/demandes-bac"
          element={
            <ProtectedMairie>
              <DemandesBac />
            </ProtectedMairie>
          }
        />

        <Route
          path="/calendrier"
          element={
            <ProtectedMairie>
              <CalendrierMairie />
            </ProtectedMairie>
          }
        />

        <Route
          path="/avis"
          element={
            <ProtectedMairie>
              <AvisMairie />
            </ProtectedMairie>
          }
        />

        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </BrowserRouter>
  );
}