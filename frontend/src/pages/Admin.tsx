import { useEffect, useState } from "react";
import api from "../services/api";

export default function Admin() {
  const [users, setUsers] = useState<any[]>([]);
  const [teams, setTeams] = useState<any[]>([]);
  const [projects, setProjects] = useState<any[]>([]);
  const [u, setU] = useState({ name: "", email: "", password: "", role: "USER", team_id: null as number | null });
  const [assign, setAssign] = useState({ user_id: 0, team_id: 0 });
  const [ap, setAp] = useState({ user_id: 0, project_id: 0 });

  const load = () => Promise.all([
    api.get("/users").then((r) => setUsers(r.data)),
    api.get("/teams").then((r) => setTeams(r.data)),
    api.get("/projects").then((r) => setProjects(r.data)),
  ]);
  useEffect(() => { load(); }, []);

  const createUser = async (e: React.FormEvent) => {
    e.preventDefault();
    await api.post("/users", u);
    setU({ name: "", email: "", password: "", role: "USER", team_id: null }); load();
  };

  return (
    <div className="max-w-5xl space-y-8">
      <h1 className="text-2xl font-semibold">Admin Panel</h1>

      <section className="bg-white border rounded-2xl p-6">
        <h2 className="font-medium mb-3">Create User</h2>
        <form onSubmit={createUser} className="grid grid-cols-5 gap-2">
          <input className="border rounded-lg px-3 py-2" placeholder="Name" value={u.name} onChange={(e) => setU({ ...u, name: e.target.value })} />
          <input className="border rounded-lg px-3 py-2" placeholder="Email" value={u.email} onChange={(e) => setU({ ...u, email: e.target.value })} />
          <input className="border rounded-lg px-3 py-2" placeholder="Password" type="password" value={u.password} onChange={(e) => setU({ ...u, password: e.target.value })} />
          <select className="border rounded-lg px-3 py-2" value={u.role} onChange={(e) => setU({ ...u, role: e.target.value })}>
            <option>USER</option><option>TL</option><option>ADMIN</option>
          </select>
          <select className="border rounded-lg px-3 py-2" value={u.team_id ?? ""} onChange={(e) => setU({ ...u, team_id: e.target.value ? Number(e.target.value) : null })}>
            <option value="">No team</option>
            {teams.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
          <button className="col-span-5 bg-indigo-600 text-white rounded-lg py-2">Create</button>
        </form>
      </section>

      <section className="bg-white border rounded-2xl p-6">
        <h2 className="font-medium mb-3">Assign User → Team</h2>
        <div className="grid grid-cols-3 gap-2">
          <select className="border rounded-lg px-3 py-2" value={assign.user_id} onChange={(e) => setAssign({ ...assign, user_id: Number(e.target.value) })}>
            <option value={0}>Select user</option>{users.map((x) => <option key={x.id} value={x.id}>{x.email}</option>)}
          </select>
          <select className="border rounded-lg px-3 py-2" value={assign.team_id} onChange={(e) => setAssign({ ...assign, team_id: Number(e.target.value) })}>
            <option value={0}>Select team</option>{teams.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
          </select>
          <button onClick={async () => { await api.post("/assign-user", assign); load(); }} className="bg-slate-900 text-white rounded-lg">Assign</button>
        </div>
      </section>

      <section className="bg-white border rounded-2xl p-6">
        <h2 className="font-medium mb-3">Assign Project → User</h2>
        <div className="grid grid-cols-3 gap-2">
          <select className="border rounded-lg px-3 py-2" value={ap.user_id} onChange={(e) => setAp({ ...ap, user_id: Number(e.target.value) })}>
            <option value={0}>Select user</option>{users.map((x) => <option key={x.id} value={x.id}>{x.email}</option>)}
          </select>
          <select className="border rounded-lg px-3 py-2" value={ap.project_id} onChange={(e) => setAp({ ...ap, project_id: Number(e.target.value) })}>
            <option value={0}>Select project</option>{projects.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
          </select>
          <button onClick={async () => { await api.post("/assign-project", ap); load(); }} className="bg-slate-900 text-white rounded-lg">Assign</button>
        </div>
      </section>

      <section className="bg-white border rounded-2xl p-6">
        <h2 className="font-medium mb-3">All Users</h2>
        <table className="w-full text-sm">
          <thead className="text-left text-slate-500"><tr><th className="p-2">Name</th><th>Email</th><th>Role</th><th>Team</th></tr></thead>
          <tbody>
            {users.map((x) => <tr key={x.id} className="border-t"><td className="p-2">{x.name}</td><td>{x.email}</td><td>{x.role}</td><td>{x.team_id ?? "-"}</td></tr>)}
          </tbody>
        </table>
      </section>
    </div>
  );
}
