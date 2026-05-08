const db = globalThis.__B44_DB__ || { auth:{ isAuthenticated: async()=>false, me: async()=>null }, entities:new Proxy({}, { get:()=>({ filter:async()=>[], get:async()=>null, create:async()=>({}), update:async()=>({}), delete:async()=>({}) }) }), integrations:{ Core:{ UploadFile:async()=>({ file_url:'' }) } } };

import { useState, useEffect } from "react";
import { Link } from "react-router-dom";

import { motion } from "framer-motion";
import { Bookmark, Trash2, Search, Loader2, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import JobCard from "../components/JobCard";
import { toast } from "sonner";

export default function Bookmarks() {
  const [user, setUser] = useState(null);
  const [bookmarks, setBookmarks] = useState([]);
  const [jobs, setJobs] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      const me = await db.auth.me();
      setUser(me);
      const bms = await db.entities.Bookmark.filter({ user_email: me.email }, "-created_date");
      setBookmarks(bms);
      const jobPromises = bms.map(b => db.entities.Job.get(b.job_id).catch(() => null));
      const jobData = await Promise.all(jobPromises);
      setJobs(jobData.filter(Boolean));
      setLoading(false);
    };
    load();
  }, []);

  const handleRemove = async (jobId) => {
    const bm = bookmarks.find(b => b.job_id === jobId);
    if (bm) await db.entities.Bookmark.delete(bm.id);
    setBookmarks(prev => prev.filter(b => b.job_id !== jobId));
    setJobs(prev => prev.filter(j => j.id !== jobId));
    toast.success("Removed from saved");
  };

  const filtered = jobs.filter(j =>
    !search || j.title?.toLowerCase().includes(search.toLowerCase()) || j.company_name?.toLowerCase().includes(search.toLowerCase())
  );

  if (loading) return <div className="flex items-center justify-center h-64"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>;

  return (
    <div className="space-y-6 pb-24">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-heading text-3xl font-bold">Saved Jobs</h1>
          <p className="text-muted-foreground mt-1 text-sm">{jobs.length} jobs saved</p>
        </div>
        {jobs.length > 0 && (
          <Button variant="outline" size="sm" className="rounded-xl text-xs text-red-600 border-red-200 gap-1" onClick={async () => {
            for (const bm of bookmarks) await db.entities.Bookmark.delete(bm.id);
            setBookmarks([]); setJobs([]);
            toast.success("All bookmarks cleared");
          }}>
            <Trash2 className="w-3 h-3" /> Clear All
          </Button>
        )}
      </div>

      {jobs.length > 0 && (
        <div className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
          <Input placeholder="Search saved jobs..." value={search} onChange={(e) => setSearch(e.target.value)}
            className="pl-12 h-12 rounded-xl bg-card border-border/50" />
        </div>
      )}

      {jobs.length === 0 ? (
        <div className="text-center py-20 space-y-4">
          <div className="w-20 h-20 rounded-3xl bg-muted flex items-center justify-center mx-auto">
            <Bookmark className="w-10 h-10 text-muted-foreground" />
          </div>
          <h3 className="font-heading font-bold text-lg">No saved jobs yet</h3>
          <p className="text-muted-foreground text-sm">Bookmark jobs you're interested in to find them here</p>
          <Link to="/jobs"><Button className="gradient-primary text-white rounded-xl">Browse Jobs</Button></Link>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((job, i) => (
            <div key={job.id} className="relative group">
              <JobCard job={job} index={i} isBookmarked={true} onBookmark={handleRemove} />
            </div>
          ))}
        </div>
      )}

      {filtered.length === 0 && jobs.length > 0 && (
        <div className="text-center py-12 text-muted-foreground">No saved jobs match "{search}"</div>
      )}
    </div>
  );
}