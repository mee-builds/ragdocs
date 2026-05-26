import { NavLink } from "react-router-dom";
import { useAuth } from "../context/authStore";

const item = "block px-4 py-2 rounded-lg hover:bg-slate-100 text-slate-700";
const active = "bg-indigo-50 text-indigo-700 font-medium";

export default function Sidebar() {
  const { user, logout } = useAuth();
  const role = user?.role;
  const link = (to: string, label: string) => (
    <NavLink to={to} end className={({ isActive }) => `${item} ${isActive ? active : ""}`}>{label}</NavLink>
  );
  return (
    <aside className="w-64 bg-white border-r flex flex-col">
      <div className="p-5 border-b">
        <div className="text-lg font-semibold text-slate-900">Secure</div>
        <div className="text-xs text-slate-500 mt-1">{user?.email} · {role}</div>
      </div>
      <nav className="flex-1 p-3 space-y-1">
        {link("/", "Dashboard")}
        {link("/teams", "Teams")}
        {link("/projects", "Projects")}
        {link("/documents", "Documents")}
        {(role === "ADMIN" || role === "TL") && link("/upload", "Upload")}
        {link("/chat", "Chatbot")}
        {role === "ADMIN" && link("/admin", "Admin")}
      </nav>
      <button onClick={logout} className="m-3 px-4 py-2 text-sm rounded-lg bg-slate-900 text-white hover:bg-slate-800">
        Logout
      </button>
    </aside>
  );
}
