import { useEffect, useState } from "react";
import api from "../services/api";

export default function Upload() {
  const [projects, setProjects] = useState<any[]>([]);
  const [projectId, setProjectId] = useState(0);
  const [file, setFile] = useState<File | null>(null);
  const [msg, setMsg] = useState(""); const [loading, setLoading] = useState(false);

  useEffect(() => {
    api.get("/projects").then((r) => { setProjects(r.data); if (r.data[0]) setProjectId(r.data[0].id); });
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setMsg(""); if (!file) return;
    setLoading(true);
    const fd = new FormData();
    fd.append("file", file); fd.append("project_id", String(projectId));
    try {
      await api.post("/documents/upload", fd, { headers: { "Content-Type": "multipart/form-data" } });
      setMsg("Uploaded and indexed."); setFile(null);
    } catch (e: any) {
      setMsg(e.response?.data?.detail || "Upload failed");
    } finally { setLoading(false); }
  };

  return (
    <div className="max-w-xl">
      <h1 className="text-2xl font-semibold mb-4">Upload Document</h1>
      <form onSubmit={submit} className="bg-white border rounded-2xl p-6 space-y-4">
        <select className="w-full border rounded-lg px-3 py-2" value={projectId} onChange={(e) => setProjectId(Number(e.target.value))}>
          {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
        <input type="file" accept=".pdf,.docx,.txt" onChange={(e) => setFile(e.target.files?.[0] || null)} />
        <button disabled={loading || !file} className="bg-indigo-600 text-white rounded-lg px-4 py-2 disabled:opacity-60">
          {loading ? "Uploading…" : "Upload"}
        </button>
        {msg && <div className="text-sm text-slate-600">{msg}</div>}
      </form>
    </div>
  );
}
