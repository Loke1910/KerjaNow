const db = globalThis.__B44_DB__ || { auth:{ isAuthenticated: async()=>false, me: async()=>null }, entities:new Proxy({}, { get:()=>({ filter:async()=>[], get:async()=>null, create:async()=>({}), update:async()=>({}), delete:async()=>({}) }) }), integrations:{ Core:{ UploadFile:async()=>({ file_url:'' }) } } };

import { useState, useEffect } from "react";
import { Link } from "react-router-dom";

import { motion, AnimatePresence } from "framer-motion";
import {
  Briefcase, Clock, CheckCircle, XCircle, Eye, MessageCircle,
  Loader2, RotateCcw, TrendingUp, CalendarCheck, UserCheck,
  Filter, Search, ChevronDown
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "sonner";
import moment from "moment";
import ApplicationTimeline from "../components/ApplicationTimeline";

const statusConfig = {
  pending:     { color: "bg-amber-500/10 text-amber-600 border-amber-200 dark:border-amber-800",   icon: Clock,          label: "Pending",      dot: "bg-amber-400" },
  reviewed:    { color: "bg-blue-500/10 text-blue-600 border-blue-200 dark:border-blue-800",       icon: Eye,            label: "Reviewed",     dot: "bg-blue-500" },
  shortlisted: { color: "bg-purple-500/10 text-purple-600 border-purple-200 dark:border-purple-800", icon: UserCheck,    label: "Shortlisted",  dot: "bg-purple-500" },
  interview:   { color: "bg-sky-500/10 text-sky-600 border-sky-200 dark:border-sky-800",           icon: CalendarCheck,  label: "Interview",    dot: "bg-sky-500" },
  accepted:    { color: "bg-emerald-500/10 text-emerald-600 border-emerald-200 dark:border-emerald-800", icon: CheckCircle, label: "Accepted",  dot: "bg-emerald-500" },
  rejected:    { color: "bg-red-500/10 text-red-600 border-red-200 dark:border-red-800",           icon: XCircle,        label: "Rejected",     dot: "bg-red-500" },
  withdrawn:   { color: "bg-gray-400/10 text-gray-500 border-gray-200 dark:border-gray-700",       icon: RotateCcw,      label: "Withdrawn",    dot: "bg-gray-400" },
};

const tabs = ["all", "pending", "shortlisted", "interview", "accepted", "rejected"];

export default function Applications() {
  const [user, setUser] = useState(null);
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [withdrawId, setWithdrawId] = useState(null);
  const [activeTab, setActiveTab] = useState("all");
  const [search, setSearch] = useState("");
  const [expandedId, setExpandedId] = useState(null);

  useEffect(() => {
    const load = async () => {
      const me = await db.auth.me();
      setUser(me);
      const apps = await db.entities.Application.filter({ applicant_email: me.email }, "-created_date");
      setApplications(apps);
      setLoading(false);
    };
    load();
  }, []);

  const handleWithdraw = async () => {
    await db.entities.Application.update(withdrawId, { status: "withdrawn" });
    setApplications(prev => prev.map(a => a.id === withdrawId ? { ...a, status: "withdrawn" } : a));
    setWithdrawId(null);
    toast.success("Application withdrawn");
  };

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <Loader2 className="w-8 h-8 animate-spin text-primary" />
    </div>
  );

  const stats = [
    { label: "Total", value: applications.length, color: "text-foreground", bg: "bg-secondary/60" },
    { label: "Pending", value: applications.filter(a => a.status === "pending").length, color: "text-amber-600", bg: "bg-amber-500/10" },
    { label: "Shortlisted", value: applications.filter(a => ["shortlisted", "interview"].includes(a.status)).length, color: "text-purple-600", bg: "bg-purple-500/10" },
    { label: "Accepted", value: applications.filter(a => a.status === "accepted").length, color: "text-emerald-600", bg: "bg-emerald-500/10" },
  ];

  const successRate = applications.length > 0
    ? Math.round((applications.filter(a => a.status === "accepted").length / applications.length) * 100)
    : 0;

  const filtered = applications
    .filter(a => activeTab === "all" || a.status === activeTab)
    .filter(a => !search || a.job_title?.toLowerCase().includes(search.toLowerCase()) || a.company_name?.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="max-w-3xl mx-auto space-y-6 pb-24">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-jakarta font-extrabold text-3xl">My Applications</h1>
          <p className="text-muted-foreground text-sm mt-1">Track every step of your job journey</p>
        </div>
        {applications.length > 0 && (
          <div className="text-right">
            <p className="text-2xl font-jakarta font-extrabold text-primary">{successRate}%</p>
            <p className="text-xs text-muted-foreground">Success Rate</p>
          </div>
        )}
      </div>

      {/* Stats */}
      <div className="grid grid-cols-4 gap-3">
        {stats.map((s, i) => (
          <motion.div key={i} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}
            className={`${s.bg} rounded-2xl p-3 text-center border border-border/40`}>
            <div className={`font-jakarta font-extrabold text-2xl ${s.color}`}>{s.value}</div>
            <div className="text-xs text-muted-foreground mt-0.5">{s.label}</div>
          </motion.div>
        ))}
      </div>

      {/* Progress bar */}
      {applications.length > 0 && (
        <div className="bg-card rounded-2xl border border-border/50 p-4 space-y-2">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span className="font-medium">Application Pipeline</span>
            <span>{applications.length} total applications</span>
          </div>
          <div className="flex h-2.5 rounded-full overflow-hidden gap-0.5">
            {["pending","reviewed","shortlisted","interview","accepted","rejected","withdrawn"].map(s => {
              const count = applications.filter(a => a.status === s).length;
              if (!count) return null;
              const pct = (count / applications.length) * 100;
              const colors = { pending:"bg-amber-400", reviewed:"bg-blue-400", shortlisted:"bg-purple-500", interview:"bg-sky-500", accepted:"bg-emerald-500", rejected:"bg-red-400", withdrawn:"bg-gray-300" };
              return <div key={s} className={"rounded-full " + colors[s]} style={{ width: pct + "%" }} title={s + ": " + count} />;
            })}
          </div>
          <div className="flex flex-wrap gap-3 text-[10px]">
            {Object.entries(statusConfig).map(([k, v]) => {
              const count = applications.filter(a => a.status === k).length;
              if (!count) return null;
              return (
                <span key={k} className="flex items-center gap-1 text-muted-foreground">
                  <span className={"w-2 h-2 rounded-full " + v.dot} />{v.label}: {count}
                </span>
              );
            })}
          </div>
        </div>
      )}

      {applications.length === 0 ? (
        <div className="text-center py-20 space-y-4">
          <div className="w-20 h-20 rounded-3xl gradient-primary flex items-center justify-center mx-auto glow-primary">
            <Briefcase className="w-10 h-10 text-white" />
          </div>
          <h3 className="font-jakarta font-bold text-xl">No applications yet</h3>
          <p className="text-muted-foreground text-sm">Start applying to jobs to track them here</p>
          <Link to="/jobs"><Button className="gradient-primary text-white rounded-xl px-6">Browse Jobs</Button></Link>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Filter row */}
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Search job or company..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="pl-9 rounded-xl h-10"
              />
            </div>
            <div className="flex gap-1.5 overflow-x-auto pb-0.5">
              {tabs.map(tab => (
                <button key={tab} onClick={() => setActiveTab(tab)}
                  className={"px-3 py-1.5 rounded-xl text-xs font-semibold capitalize whitespace-nowrap transition-all " + (activeTab === tab ? "gradient-primary text-white shadow-sm" : "bg-secondary text-muted-foreground hover:bg-border")}>
                  {tab} {tab !== "all" && applications.filter(a => a.status === tab).length > 0 && (
                    <span className="ml-1 opacity-70">({applications.filter(a => a.status === tab).length})</span>
                  )}
                </button>
              ))}
            </div>
          </div>

          {/* Application cards */}
          <AnimatePresence>
            {filtered.length === 0 ? (
              <p className="text-center py-10 text-muted-foreground text-sm">No applications match this filter</p>
            ) : (
              filtered.map((app, i) => {
                const cfg = statusConfig[app.status] || statusConfig.pending;
                const Icon = cfg.icon;
                const isExpanded = expandedId === app.id;

                return (
                  <motion.div key={app.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -5 }}
                    transition={{ delay: i * 0.04 }}
                    className="bg-card rounded-2xl border border-border/50 overflow-hidden shadow-sm hover:shadow-md transition-shadow">

                    {/* Status accent bar */}
                    <div className={"h-1 w-full " + cfg.dot} />

                    <div className="p-4 space-y-3">
                      {/* Main row */}
                      <div className="flex items-start gap-3">
                        <div className="w-12 h-12 rounded-xl gradient-primary flex items-center justify-center text-white font-bold text-base shrink-0 font-jakarta">
                          {app.company_name?.[0]}
                        </div>
                        <div className="flex-1 min-w-0">
                          <h3 className="font-jakarta font-bold text-sm leading-tight">{app.job_title}</h3>
                          <p className="text-xs text-muted-foreground">{app.company_name}</p>
                          <p className="text-xs text-muted-foreground/70 mt-0.5">{moment(app.created_date).fromNow()}</p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <Badge className={cfg.color + " text-xs border flex items-center gap-1"}>
                            <Icon className="w-3 h-3" /> {cfg.label}
                          </Badge>
                          <button onClick={() => setExpandedId(isExpanded ? null : app.id)}
                            className="w-7 h-7 rounded-lg bg-secondary flex items-center justify-center transition-all hover:bg-border">
                            <ChevronDown className={"w-4 h-4 text-muted-foreground transition-transform " + (isExpanded ? "rotate-180" : "")} />
                          </button>
                        </div>
                      </div>

                      {/* Timeline */}
                      <ApplicationTimeline
                        status={app.status}
                        interviewDate={app.interview_date}
                        interviewLocation={app.interview_location}
                      />

                      {/* Expanded section */}
                      <AnimatePresence>
                        {isExpanded && (
                          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="space-y-3 pt-1 border-t border-border/50">
                            {app.cover_note && (
                              <div className="bg-secondary/50 rounded-xl p-3">
                                <p className="text-xs font-semibold text-muted-foreground mb-1">Your Cover Note</p>
                                <p className="text-xs text-muted-foreground italic">"{app.cover_note}"</p>
                              </div>
                            )}
                            {app.interview_notes && (
                              <div className="bg-sky-500/10 border border-sky-200 dark:border-sky-900 rounded-xl p-3">
                                <p className="text-xs font-semibold text-sky-700 dark:text-sky-400 mb-1">Interview Notes from Employer</p>
                                <p className="text-xs text-muted-foreground">{app.interview_notes}</p>
                              </div>
                            )}
                            {app.employer_notes && (
                              <div className="bg-blue-500/10 border border-blue-200 dark:border-blue-900 rounded-xl p-3">
                                <p className="text-xs font-semibold text-blue-700 dark:text-blue-400 mb-1">Employer Feedback</p>
                                <p className="text-xs text-muted-foreground">{app.employer_notes}</p>
                              </div>
                            )}

                            {/* Actions */}
                            <div className="flex gap-2 flex-wrap">
                              <Link to={"/job/" + app.job_id} className="flex-1 min-w-[100px]">
                                <Button variant="outline" size="sm" className="w-full rounded-xl h-8 text-xs gap-1">
                                  <Eye className="w-3 h-3" /> View Job
                                </Button>
                              </Link>
                              <Link to="/messages" className="flex-1 min-w-[100px]">
                                <Button variant="outline" size="sm" className="w-full rounded-xl h-8 text-xs gap-1">
                                  <MessageCircle className="w-3 h-3" /> Message
                                </Button>
                              </Link>
                              {app.status === "pending" && (
                                <Button variant="outline" size="sm" className="rounded-xl h-8 text-xs text-red-600 border-red-200 hover:bg-red-50"
                                  onClick={() => setWithdrawId(app.id)}>
                                  <RotateCcw className="w-3 h-3 mr-1" /> Withdraw
                                </Button>
                              )}
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  </motion.div>
                );
              })
            )}
          </AnimatePresence>
        </div>
      )}

      {/* Withdraw confirm dialog */}
      <Dialog open={!!withdrawId} onOpenChange={() => setWithdrawId(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>Withdraw Application?</DialogTitle></DialogHeader>
          <p className="text-sm text-muted-foreground">This will notify the employer. You cannot undo this action.</p>
          <div className="flex gap-2 mt-2">
            <Button variant="outline" onClick={() => setWithdrawId(null)} className="flex-1 rounded-xl">Cancel</Button>
            <Button onClick={handleWithdraw} className="flex-1 rounded-xl bg-red-500 hover:bg-red-600 text-white">Withdraw</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}