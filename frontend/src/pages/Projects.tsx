import { useEffect, useState } from "react";
import api from "../services/api";
import { useAuth } from "../context/authStore";

export default function Projects() {
  const { user } = useAuth();
  const [projects, setProjects] = useState<any[]>([]);
  const [teams, setTeams] = useState<any[]>([]);
  const [form, setForm] = useState({ name: "", description: "", team_id: 0 });
  const load = () => api.get("/projects").then((r) => setProjects(r.data));
  useEffect(() => {
    load();
    api.get("/teams").then((r) => { setTeams(r.data); if (r.data[0]) setForm((f) => ({ ...f, team_id: r.data[0].id })); });
  }, []);
  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    await api.post("/projects", form);
    setForm({ ...form, name: "", description: "" }); load();
  };
  const canCreate = user?.role === "ADMIN" || user?.role === "TL";
  return (
    <div className="max-w-4xl">
      <h1 className="text-2xl font-semibold mb-4">Projects</h1>
      {canCreate && (
        <form onSubmit={create} className="bg-white border rounded-2xl p-4 mb-6 grid grid-cols-4 gap-2">
          <input className="border rounded-lg px-3 py-2 col-span-1" placeholder="Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <input className="border rounded-lg px-3 py-2 col-span-2" placeholder="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          <select className="border rounded-lg px-3 py-2" value={form.team_id} onChange={(e) => setForm({ ...form, team_id: Number(e.target.value) })}>
            {teams.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
          <button className="bg-indigo-600 text-white rounded-lg px-4 py-2 col-span-4">Create project</button>
        </form>
      )}
      <div className="bg-white border rounded-2xl divide-y">
        {projects.map((p) => (
          <div key={p.id} className="p-4">
            <div className="font-medium">{p.name}</div>
            <div className="text-sm text-slate-500">{p.description}</div>
            <div className="text-xs text-slate-400">team #{p.team_id}</div>
          </div>
        ))}
        {projects.length === 0 && <div className="p-4 text-slate-400">No projects</div>}
      </div>
    </div>
  );
}
