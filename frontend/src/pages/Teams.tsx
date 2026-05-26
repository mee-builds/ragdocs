import { useEffect, useState } from "react";
import api from "../services/api";
import { useAuth } from "../context/authStore";

export default function Teams() {
  const { user } = useAuth();
  const [teams, setTeams] = useState<any[]>([]);
  const [name, setName] = useState("");
  const load = () => api.get("/teams").then((r) => setTeams(r.data));
  useEffect(() => { load(); }, []);
  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    await api.post("/teams", { name }); setName(""); load();
  };
  return (
    <div className="max-w-3xl">
      <h1 className="text-2xl font-semibold mb-4">Teams</h1>
      {user?.role === "ADMIN" && (
        <form onSubmit={create} className="flex gap-2 mb-6">
          <input className="border rounded-lg px-3 py-2 flex-1" placeholder="Team name" value={name} onChange={(e) => setName(e.target.value)} />
          <button className="bg-indigo-600 text-white rounded-lg px-4">Create</button>
        </form>
      )}
      <div className="bg-white border rounded-2xl divide-y">
        {teams.map((t) => <div key={t.id} className="p-4">{t.name} <span className="text-xs text-slate-400">#{t.id}</span></div>)}
        {teams.length === 0 && <div className="p-4 text-slate-400">No teams</div>}
      </div>
    </div>
  );
}
