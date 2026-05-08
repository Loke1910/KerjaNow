const db = globalThis.__B44_DB__ || { auth:{ isAuthenticated: async()=>false, me: async()=>null }, entities:new Proxy({}, { get:()=>({ filter:async()=>[], get:async()=>null, create:async()=>({}), update:async()=>({}), delete:async()=>({}) }) }), integrations:{ Core:{ UploadFile:async()=>({ file_url:'' }) } } };

import { useState, useEffect } from "react";

import { motion } from "framer-motion";
import {
  Shield, Users, Briefcase, Flag, CheckCircle, XCircle, Eye,
  Trash2, Loader2, Building2, FileText, Bell
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "sonner";
import moment from "moment";

export default function AdminPanel() {
  const [user, setUser] = useState(null);
  const [users, setUsers] = useState([]);
  const [jobs, setJobs] = useState([]);
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [docView, setDocView] = useState(null);

  useEffect(() => {
    const load = async () => {
      const me = await db.auth.me();
      setUser(me);
      const allUsers = await db.entities.User.list("-created_date", 100);
      setUsers(allUsers);
      const allJobs = await db.entities.Job.list("-created_date", 100);
      setJobs(allJobs);
      const allReports = await db.entities.Report.filter({ status: "pending" }, "-created_date", 50);
      setReports(allReports);
      setLoading(false);
    };
    load();
  }, []);

  if (loading) return <div className="flex items-center justify-center h-64"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>;

  if (user?.role !== "admin") {
    return (
      <div className="text-center py-16">
        <Shield className="w-16 h-16 text-destructive mx-auto mb-4" />
        <h2 className="font-heading text-2xl font-bold">Access Denied</h2>
        <p className="text-muted-foreground mt-2">Admin access required</p>
      </div>
    );
  }

  // Verify user identity
  const verifyUser = async (userId, verified) => {
    await db.entities.User.update(userId, { identity_verified: verified });
    setUsers(prev => prev.map(u => u.id === userId ? { ...u, identity_verified: verified } : u));
    const target = users.find(u => u.id === userId);
    if (target) {
      await db.entities.Notification.create({
        user_email: target.email,
        title: verified ? "✅ Identity Verified!" : "❌ Verification Rejected",
        message: verified ? "Your identity has been verified by admin." : "Your identity verification was rejected. Please re-upload.",
        type: "verification",
      });
    }
    toast.success(verified ? "User verified" : "Verification rejected");
  };

  // Approve / reject employer
  const verifyEmployer = async (userId, status) => {
    await db.entities.User.update(userId, { employer_verified: status });
    setUsers(prev => prev.map(u => u.id === userId ? { ...u, employer_verified: status } : u));
    const target = users.find(u => u.id === userId);
    if (target) {
      await db.entities.Notification.create({
        user_email: target.email,
        title: status === "approved" ? "🎉 Company Approved!" : "❌ Company Rejected",
        message: status === "approved"
          ? "Your company has been verified. You can now post jobs!"
          : "Your company verification was rejected. Please update your SSM documents.",
        type: "verification",
      });
    }
    toast.success(`Employer ${status}`);
  };

  // Remove job
  const removeJob = async (jobId) => {
    await db.entities.Job.update(jobId, { status: "removed" });
    setJobs(prev => prev.map(j => j.id === jobId ? { ...j, status: "removed" } : j));
    toast.success("Job removed");
  };

  // Resolve report
  const resolveReport = async (reportId, resolved) => {
    await db.entities.Report.update(reportId, { status: resolved ? "resolved" : "dismissed" });
    setReports(prev => prev.filter(r => r.id !== reportId));
    toast.success(resolved ? "Report resolved" : "Report dismissed");
  };

  const pendingUsers = users.filter(u => u.id_document_url && !u.identity_verified);
  const pendingEmployers = users.filter(u => u.role === "employer" && u.employer_verified === "pending" && u.ssm_document_url);
  const activeJobs = jobs.filter(j => j.status === "active");

  const stats = [
    { label: "Total Users", value: users.length, icon: Users, color: "from-violet-500 to-purple-600" },
    { label: "Pending ID Verify", value: pendingUsers.length, icon: Shield, color: "from-amber-500 to-orange-600" },
    { label: "Pending Employers", value: pendingEmployers.length, icon: Building2, color: "from-blue-500 to-cyan-600" },
    { label: "Reports", value: reports.length, icon: Flag, color: "from-red-500 to-rose-600" },
  ];

  return (
    <div className="space-y-6 pb-24">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl gradient-primary flex items-center justify-center glow-primary">
          <Shield className="w-5 h-5 text-white" />
        </div>
        <div>
          <h1 className="font-jakarta font-extrabold text-3xl">Admin Panel</h1>
          <p className="text-muted-foreground text-sm">Full platform control</p>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((s, i) => (
          <motion.div key={i} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}
            className="p-5 bg-card rounded-2xl border border-border/50">
            <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${s.color} flex items-center justify-center mb-3`}>
              <s.icon className="w-5 h-5 text-white" />
            </div>
            <div className="font-heading font-bold text-3xl">{s.value}</div>
            <div className="text-sm text-muted-foreground mt-0.5">{s.label}</div>
          </motion.div>
        ))}
      </div>

      <Tabs defaultValue="users">
        <TabsList className="rounded-xl w-full grid grid-cols-4">
          <TabsTrigger value="users" className="rounded-lg text-xs">Users {pendingUsers.length > 0 && `(${pendingUsers.length})`}</TabsTrigger>
          <TabsTrigger value="employers" className="rounded-lg text-xs">Employers {pendingEmployers.length > 0 && `(${pendingEmployers.length})`}</TabsTrigger>
          <TabsTrigger value="jobs" className="rounded-lg text-xs">Jobs ({activeJobs.length})</TabsTrigger>
          <TabsTrigger value="reports" className="rounded-lg text-xs">Reports {reports.length > 0 && `(${reports.length})`}</TabsTrigger>
        </TabsList>

        {/* Users Tab */}
        <TabsContent value="users" className="space-y-3 mt-4">
          <h3 className="font-heading font-semibold text-sm text-muted-foreground">Identity Verifications</h3>
          {pendingUsers.length === 0 ? (
            <p className="text-center py-8 text-muted-foreground">No pending verifications</p>
          ) : (
            pendingUsers.map((u, i) => (
              <motion.div key={u.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.04 }}
                className="flex items-center gap-3 p-4 bg-card rounded-2xl border border-border/50">
                <div className="w-10 h-10 rounded-xl gradient-primary flex items-center justify-center text-white font-bold shrink-0">
                  {u.full_name?.[0] || "?"}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-sm">{u.full_name}</p>
                  <p className="text-xs text-muted-foreground">{u.email}</p>
                  <p className="text-xs text-muted-foreground">{u.id_type} • {moment(u.created_date).fromNow()}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Button size="sm" variant="outline" className="h-8 rounded-xl gap-1 text-xs" onClick={() => setDocView(u.id_document_url)}>
                    <Eye className="w-3 h-3" /> View
                  </Button>
                  <Button size="sm" className="h-8 rounded-xl gap-1 text-xs bg-emerald-500 hover:bg-emerald-600 text-white" onClick={() => verifyUser(u.id, true)}>
                    <CheckCircle className="w-3 h-3" /> Verify
                  </Button>
                  <Button size="sm" variant="outline" className="h-8 rounded-xl gap-1 text-xs text-red-600 border-red-300 hover:bg-red-50" onClick={() => verifyUser(u.id, false)}>
                    <XCircle className="w-3 h-3" /> Reject
                  </Button>
                </div>
              </motion.div>
            ))
          )}

          <h3 className="font-heading font-semibold text-sm text-muted-foreground pt-2">All Users ({users.length})</h3>
          {users.map((u, i) => (
            <div key={u.id} className="flex items-center gap-3 p-3 bg-card rounded-xl border border-border/50">
              <div className="w-9 h-9 rounded-xl bg-secondary flex items-center justify-center text-sm font-bold shrink-0">
                {u.full_name?.[0] || "?"}
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-medium text-sm">{u.full_name}</p>
                <p className="text-xs text-muted-foreground">{u.email}</p>
              </div>
              <div className="flex gap-1.5 shrink-0">
                <Badge variant="outline" className="text-xs">{u.role || "user"}</Badge>
                {u.identity_verified && <Badge className="text-xs bg-emerald-500/10 text-emerald-600 border-0">Verified</Badge>}
              </div>
            </div>
          ))}
        </TabsContent>

        {/* Employers Tab */}
        <TabsContent value="employers" className="space-y-3 mt-4">
          {pendingEmployers.length === 0 ? (
            <p className="text-center py-8 text-muted-foreground">No pending employer verifications</p>
          ) : (
            pendingEmployers.map((u, i) => (
              <motion.div key={u.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.04 }}
                className="p-4 bg-card rounded-2xl border border-amber-200 dark:border-amber-900">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    {u.company_logo_url ? (
                      <img src={u.company_logo_url} alt="" className="w-12 h-12 rounded-xl object-cover" />
                    ) : (
                      <div className="w-12 h-12 rounded-xl gradient-primary flex items-center justify-center text-white font-bold">
                        {u.company_name?.[0] || "?"}
                      </div>
                    )}
                    <div>
                      <p className="font-heading font-semibold">{u.company_name || "Unnamed Company"}</p>
                      <p className="text-xs text-muted-foreground">{u.email}</p>
                      {u.company_description && <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">{u.company_description}</p>}
                    </div>
                  </div>
                  <Badge className="bg-amber-500/10 text-amber-600 border-0">pending</Badge>
                </div>
                <div className="flex gap-2 mt-3">
                  {u.ssm_document_url && (
                    <Button size="sm" variant="outline" className="h-8 rounded-xl gap-1 text-xs" onClick={() => setDocView(u.ssm_document_url)}>
                      <FileText className="w-3 h-3" /> SSM Doc
                    </Button>
                  )}
                  <Button size="sm" className="h-8 rounded-xl gap-1 text-xs bg-emerald-500 hover:bg-emerald-600 text-white" onClick={() => verifyEmployer(u.id, "approved")}>
                    <CheckCircle className="w-3 h-3" /> Approve
                  </Button>
                  <Button size="sm" variant="outline" className="h-8 rounded-xl gap-1 text-xs text-red-600 border-red-300 hover:bg-red-50" onClick={() => verifyEmployer(u.id, "rejected")}>
                    <XCircle className="w-3 h-3" /> Reject
                  </Button>
                </div>
              </motion.div>
            ))
          )}
        </TabsContent>

        {/* Jobs Tab */}
        <TabsContent value="jobs" className="space-y-3 mt-4">
          {jobs.map((job, i) => (
            <div key={job.id} className="flex items-center gap-3 p-3 bg-card rounded-xl border border-border/50">
              <div className="w-10 h-10 rounded-xl bg-secondary flex items-center justify-center text-sm font-bold shrink-0">
                {job.title?.[0]}
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-medium text-sm truncate">{job.title}</p>
                <p className="text-xs text-muted-foreground">{job.company_name} • {job.location}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <Badge variant="outline" className={`text-xs ${job.status === "active" ? "border-emerald-300 text-emerald-600" : "text-muted-foreground"}`}>{job.status}</Badge>
                {job.status !== "removed" && (
                  <Button size="sm" variant="outline" className="h-7 rounded-lg text-xs text-red-600 border-red-300 hover:bg-red-50" onClick={() => removeJob(job.id)}>
                    <Trash2 className="w-3 h-3 mr-1" /> Remove
                  </Button>
                )}
              </div>
            </div>
          ))}
        </TabsContent>

        {/* Reports Tab */}
        <TabsContent value="reports" className="space-y-3 mt-4">
          {reports.length === 0 ? (
            <p className="text-center py-8 text-muted-foreground">No pending reports</p>
          ) : (
            reports.map((r, i) => (
              <motion.div key={r.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.04 }}
                className="p-4 bg-card rounded-2xl border border-red-200 dark:border-red-900">
                <div className="flex items-start justify-between">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <Badge className="bg-red-500/10 text-red-600 border-0 text-xs">{r.reason?.replace("_", " ")}</Badge>
                      <Badge variant="outline" className="text-xs">{r.target_type}</Badge>
                    </div>
                    <p className="font-medium text-sm">{r.target_name || r.target_id}</p>
                    <p className="text-xs text-muted-foreground">By: {r.reporter_email}</p>
                    {r.details && <p className="text-xs text-muted-foreground mt-1">"{r.details}"</p>}
                  </div>
                </div>
                <div className="flex gap-2 mt-3">
                  <Button size="sm" className="h-7 rounded-lg text-xs bg-emerald-500 text-white" onClick={() => resolveReport(r.id, true)}>
                    <CheckCircle className="w-3 h-3 mr-1" /> Resolve
                  </Button>
                  <Button size="sm" variant="outline" className="h-7 rounded-lg text-xs" onClick={() => resolveReport(r.id, false)}>
                    Dismiss
                  </Button>
                </div>
              </motion.div>
            ))
          )}
        </TabsContent>
      </Tabs>

      {/* Document Viewer */}
      <Dialog open={!!docView} onOpenChange={() => setDocView(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader><DialogTitle>Document Viewer</DialogTitle></DialogHeader>
          {docView && (
            docView.endsWith(".pdf") ? (
              <iframe src={docView} className="w-full h-96 rounded-xl" />
            ) : (
              <img src={docView} alt="Document" className="w-full rounded-xl max-h-[70vh] object-contain" />
            )
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}