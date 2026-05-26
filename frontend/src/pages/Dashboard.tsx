import { useEffect, useState } from "react";
import api from "../services/api";
import { useAuth } from "../context/authStore";

export default function Dashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState({ projects: 0, documents: 0, teams: 0 });
  useEffect(() => {
    (async () => {
      const [p, d, t] = await Promise.all([
        api.get("/projects").catch(() => ({ data: [] })),
        api.get("/documents").catch(() => ({ data: [] })),
        api.get("/teams").catch(() => ({ data: [] })),
      ]);
      setStats({ projects: p.data.length, documents: d.data.length, teams: t.data.length });
    })();
  }, []);
  const Card = ({ label, value }: { label: string; value: number }) => (
    <div className="bg-white rounded-2xl border p-6">
      <div className="text-sm text-slate-500">{label}</div>
      <div className="text-3xl font-semibold mt-2">{value}</div>
    </div>
  );
  return (
    <div className="max-w-5xl">
      <h1 className="text-2xl font-semibold mb-1">Welcome, {user?.name}</h1>
      <p className="text-slate-500 mb-6">Role: {user?.role}</p>
      <div className="grid grid-cols-3 gap-4">
        <Card label="Teams" value={stats.teams} />
        <Card label="Projects" value={stats.projects} />
        <Card label="Documents" value={stats.documents} />
      </div>
    </div>
  );
}
