import { useEffect, useState } from "react";
import api from "../services/api";

export default function Documents() {
  const [docs, setDocs] = useState<any[]>([]);
  const [projects, setProjects] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [selectedProjectId, setSelectedProjectId] = useState<number>(0);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadMsg, setUploadMsg] = useState("");
  const [isUploading, setIsUploading] = useState(false);

  const loadData = () => {
    Promise.all([
      api.get("/documents").then((r) => setDocs(r.data)),
      api.get("/projects").then((r) => {
        setProjects(r.data);
        if (r.data[0] && selectedProjectId === 0) {
          setSelectedProjectId(r.data[0].id);
        }
      }),
    ]).catch((err) => console.error("Error loading documents:", err));
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setUploadMsg("");
    if (!selectedFile) return;

    setIsUploading(true);
    const formData = new FormData();
    formData.append("file", selectedFile);
    formData.append("project_id", String(selectedProjectId));

    try {
      await api.post("/documents/upload", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      setUploadMsg("Document uploaded and indexed successfully!");
      setSelectedFile(null);
      setTimeout(() => {
        setIsUploadOpen(false);
        setUploadMsg("");
        loadData();
      }, 1000);
    } catch (err: any) {
      setUploadMsg(err.response?.data?.detail || "Upload failed.");
    } finally {
      setIsUploading(false);
    }
  };

  const handleDownload = async (docId: number, filename: string) => {
    try {
      // Direct raw object call prevents internal Axios interceptors from parsing blob data as text strings
      const res = await api({
        url: `/documents/download/${docId}`,
        method: "GET",
        responseType: "blob",
      });

      const blobUrl = window.URL.createObjectURL(new Blob([res.data], ));
      const link = document.createElement("a");
      link.href = blobUrl;
      link.setAttribute("download", filename);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(blobUrl);
    } catch (err) {
      console.error("Download fail details:", err);
      alert("Failed to download document.");
    }
  };

  const handleDelete = async (docId: number, filename: string) => {
    if (!window.confirm(`Are you sure you want to permanently delete "${filename}"?`)) return;
    try {
      await api.delete(`/documents/${docId}`);
      loadData();
    } catch (err: any) {
      alert(err.response?.data?.detail || "Failed to delete document.");
    }
  };

  const getProjectName = (projectId: number) => {
    const project = projects.find((p) => p.id === projectId);
    return project ? project.name : `Project #${projectId}`;
  };

  const filteredDocs = docs.filter((d) =>
    d.filename.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6 max-w-7xl mx-auto p-4 md:p-6 text-slate-100 bg-[#0b0f19] min-h-screen">
      
      {/* HEADER */}
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center border-b border-slate-800 pb-5 gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight m-0">Document Repository</h1>
          <p className="text-sm text-slate-400 m-0 mt-1">Manage project records, search index documentation, or upload files.</p>
        </div>
        <button
          onClick={() => setIsUploadOpen(true)}
          className="inline-flex items-center gap-2 self-start sm:self-center bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-sm rounded-xl px-4 h-[42px] border-none cursor-pointer transition-colors"
        >
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 16.5V9.75m0 0l3 3m-3-3l-3 3M6.75 19.5a4.5 4.5 0 01-1.41-8.775 5.25 5.25 0 0110.233-2.33 3 3 0 013.758 3.848A3.752 3.752 0 0118 19.5H6.75z" />
          </svg>
          Upload Document
        </button>
      </div>

      {/* SEARCH */}
      <div className="w-full max-w-md">
        <input
          type="text"
          className="w-full bg-slate-900/60 border border-slate-800 rounded-xl px-4 py-2.5 text-sm text-slate-200 placeholder-slate-500 outline-none focus:border-indigo-500 transition-colors"
          placeholder="Search filenames..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
      </div>

      {/* TABLE */}
      <section className="card bg-slate-900/60 border border-slate-800 rounded-2xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-800 bg-slate-950/40 text-xs font-semibold uppercase tracking-wider text-slate-400">
                <th className="px-6 py-4">File Name</th>
                <th className="px-6 py-4">Assigned Project</th>
                <th className="px-6 py-4">Date Uploaded</th>
                <th className="px-6 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {filteredDocs.map((d) => (
                <tr key={d.id} className="hover:bg-slate-800/30 transition-colors">
                  <td className="px-6 py-4 text-white font-medium truncate max-w-xs md:max-w-md">
                    {d.filename}
                  </td>
                  <td className="px-6 py-4 text-slate-300">
                    <span className="bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 px-2.5 py-1 rounded-md text-xs font-medium">
                      {getProjectName(d.project_id)}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-slate-400 text-xs">
                    {new Date(d.upload_time).toLocaleString()}
                  </td>
                  <td className="px-6 py-4 text-right">
                    <div className="inline-flex gap-2 justify-end">
                      <button
                        onClick={() => handleDownload(d.id, d.filename)}
                        title="Download Document"
                        className="p-2 text-indigo-400 hover:text-indigo-300 bg-indigo-500/10 border border-indigo-500/20 rounded-lg cursor-pointer transition-colors"
                      >
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3" />
                        </svg>
                      </button>

                      <button
                        onClick={() => handleDelete(d.id, d.filename)}
                        title="Delete Document"
                        className="p-2 text-rose-400 hover:text-rose-300 bg-rose-500/10 border border-rose-500/20 rounded-lg cursor-pointer transition-colors"
                      >
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0" />
                        </svg>
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {filteredDocs.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-6 py-10 text-center text-slate-500 italic">
                    No documents uploaded yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* UPLOAD MODAL POPUP */}
      {isUploadOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="relative w-full max-w-md bg-slate-900 border border-slate-800 p-6 shadow-2xl rounded-2xl">
            
            <button
              type="button"
              className="absolute top-4 right-4 bg-transparent border-none p-1 text-slate-400 hover:text-white transition-colors text-sm font-bold cursor-pointer"
              onClick={() => { setIsUploadOpen(false); setUploadMsg(""); setSelectedFile(null); }}
            >
              ✕
            </button>

            <h2 className="text-lg font-semibold text-white mb-1">Upload Document</h2>
            <p className="text-xs text-slate-400 mb-4">Select a document file to upload and associate it with a specific project context.</p>

            <form onSubmit={handleUploadSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">Target Project</label>
                <select
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-sm text-slate-100 focus:border-indigo-500 focus:outline-none cursor-pointer"
                  value={selectedProjectId}
                  onChange={(e) => setSelectedProjectId(Number(e.target.value))}
                >
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">Select Document File</label>
                <input
                  type="file"
                  accept=".pdf,.docx,.txt"
                  required
                  className="w-full text-xs text-slate-400 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-indigo-600/10 file:text-indigo-400 hover:file:bg-indigo-600/20 file:cursor-pointer border border-slate-700 bg-slate-950/40 p-2 rounded-xl"
                  onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                />
              </div>

              {uploadMsg && (
                <p className={`text-xs p-2.5 rounded-lg border ${
                  uploadMsg.includes("successfully") 
                    ? "text-emerald-400 bg-emerald-500/10 border-emerald-500/20" 
                    : "text-rose-400 bg-rose-500/10 border-rose-500/20"
                }`}>
                  {uploadMsg}
                </p>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  className="bg-slate-950 border border-slate-700 hover:bg-slate-800 text-slate-300 font-medium text-sm rounded-xl px-4 h-[42px] cursor-pointer"
                  onClick={() => { setIsUploadOpen(false); setUploadMsg(""); setSelectedFile(null); }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isUploading || !selectedFile}
                  className="bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 disabled:cursor-not-allowed text-white font-medium text-sm rounded-xl px-4 h-[42px] border-none cursor-pointer"
                >
                  {isUploading ? "Uploading..." : "Upload"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}