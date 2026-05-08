const db = globalThis.__B44_DB__ || { auth:{ isAuthenticated: async()=>false, me: async()=>null }, entities:new Proxy({}, { get:()=>({ filter:async()=>[], get:async()=>null, create:async()=>({}), update:async()=>({}), delete:async()=>({}) }) }), integrations:{ Core:{ UploadFile:async()=>({ file_url:'' }) } } };

import { useState, useEffect } from "react";
import { Link } from "react-router-dom";

import { motion } from "framer-motion";
import {
  Briefcase, Users, CheckCircle, XCircle, Eye, MessageCircle,
  Plus, Loader2, Clock, Shield, Phone, MapPin, FileText,
  CalendarCheck, UserCheck, StickyNote
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "sonner";
import moment from "moment";

const statusColors = {
  pending: "bg-amber-500/10 text-amber-600 border-amber-200",
  reviewed: "bg-blue-500/10 text-blue-600 border-blue-200",
  accepted: "bg-emerald-500/10 text-emerald-600 border-emerald-200",
  rejected: "bg-red-500/10 text-red-600 border-red-200",
};

export default function EmployerDashboard() {
  const [user, setUser] = useState(null);
  const [jobs, setJobs] = useState([]);
  const [applications, setApplications] = useState([]);
  const [selectedJob, setSelectedJob] = useState(null);
  const [jobApplicants, setJobApplicants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [chatApp, setChatApp] = useState(null);
  const [chatMsg, setChatMsg] = useState("");
  const [interviewApp, setInterviewApp] = useState(null);
  const [interviewDate, setInterviewDate] = useState("");
  const [interviewLocation, setInterviewLocation] = useState("");
  const [interviewNotes, setInterviewNotes] = useState("");
  const [noteApp, setNoteApp] = useState(null);
  const [noteText, setNoteText] = useState("");

  useEffect(() => {
    const load = async () => {
      const me = await db.auth.me();
      setUser(me);
      const myJobs = await db.entities.Job.filter({ employer_email: me.email }, "-created_date");
      setJobs(myJobs);
      const allApps = await db.entities.Application.filter({ employer_email: me.email }, "-created_date");
      setApplications(allApps);
      setLoading(false);
    };
    load();
  }, []);

  const handleViewApplicants = async (job) => {
    setSelectedJob(job);
    const apps = await db.entities.Application.filter({ job_id: job.id }, "-created_date");
    setJobApplicants(apps);
  };

  const handleUpdateStatus = async (appId, status, applicantEmail, jobTitle) => {
    await db.entities.Application.update(appId, { status });
    setJobApplicants(prev => prev.map(a => a.id === appId ? { ...a, status } : a));
    setApplications(prev => prev.map(a => a.id === appId ? { ...a, status } : a));
    await db.entities.Notification.create({
      user_email: applicantEmail,
      title: status === "accepted" ? "🎉 Application Accepted!" : "Application Update",
      message: `Your application for ${jobTitle} has been ${status}.`,
      type: "application_update",
    });
    toast.success(`Application ${status}`);
  };

  const handleChat = async (app) => {
    setChatApp(app);
    setChatMsg("");
  };

  const handleShortlist = async (app) => {
    await db.entities.Application.update(app.id, { status: "shortlisted" });
    setJobApplicants(prev => prev.map(a => a.id === app.id ? { ...a, status: "shortlisted" } : a));
    setApplications(prev => prev.map(a => a.id === app.id ? { ...a, status: "shortlisted" } : a));
    await db.entities.Notification.create({
      user_email: app.applicant_email,
      title: "You've been Shortlisted!",
      message: `Great news! You have been shortlisted for ${app.job_title}.`,
      type: "application_update",
    });
    toast.success("Applicant shortlisted!");
  };

  const handleScheduleInterview = async () => {
    await db.entities.Application.update(interviewApp.id, {
      status: "interview",
      interview_date: interviewDate,
      interview_location: interviewLocation,
      interview_notes: interviewNotes,
    });
    setJobApplicants(prev => prev.map(a => a.id === interviewApp.id ? { ...a, status: "interview", interview_date: interviewDate, interview_location: interviewLocation } : a));
    setApplications(prev => prev.map(a => a.id === interviewApp.id ? { ...a, status: "interview" } : a));
    await db.entities.Notification.create({
      user_email: interviewApp.applicant_email,
      title: "Interview Scheduled!",
      message: `You have an interview for ${interviewApp.job_title} on ${interviewDate}${interviewLocation ? " at " + interviewLocation : ""}.`,
      type: "application_update",
    });
    setInterviewApp(null);
    setInterviewDate(""); setInterviewLocation(""); setInterviewNotes("");
    toast.success("Interview scheduled and applicant notified!");
  };

  const handleSaveNote = async () => {
    await db.entities.Application.update(noteApp.id, { employer_notes: noteText });
    setJobApplicants(prev => prev.map(a => a.id === noteApp.id ? { ...a, employer_notes: noteText } : a));
    setNoteApp(null); setNoteText("");
    toast.success("Notes saved!");
  };

  const sendChatMessage = async () => {
    if (!chatMsg.trim()) return;
    const convId = `${chatApp.job_id}_${chatApp.applicant_email}`;
    await db.entities.ChatMessage.create({
      conversation_id: convId,
      sender_email: user.email,
      receiver_email: chatApp.applicant_email,
      message: chatMsg.trim(),
      job_title: chatApp.job_title,
    });
    await db.entities.Notification.create({
      user_email: chatApp.applicant_email,
      title: "New Message",
      message: `${user.company_name || user.full_name} sent you a message about ${chatApp.job_title}`,
      type: "message",
    });
    setChatMsg("");
    toast.success("Message sent!");
  };

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <Loader2 className="w-8 h-8 animate-spin text-primary" />
    </div>
  );

  if (user?.employer_verified !== "approved") {
    return (
      <div className="max-w-xl mx-auto text-center py-16 space-y-4">
        <div className="w-20 h-20 rounded-3xl bg-amber-500/10 flex items-center justify-center mx-auto">
          <Shield className="w-10 h-10 text-amber-600" />
        </div>
        <h2 className="font-heading text-2xl font-bold">Verification Pending</h2>
        <p className="text-muted-foreground">
          {user?.employer_verified === "rejected"
            ? "Your employer verification was rejected. Please update your documents in Profile."
            : "Your company is pending admin approval. You'll be notified once verified."}
        </p>
        <Link to="/profile">
          <Button className="gradient-primary text-white rounded-xl">
            Update Profile / Documents
          </Button>
        </Link>
      </div>
    );
  }

  const stats = [
    { label: "Active Jobs", value: jobs.filter(j => j.status === "active").length, icon: Briefcase, color: "from-violet-500 to-purple-600" },
    { label: "Total Applicants", value: applications.length, icon: Users, color: "from-blue-500 to-cyan-600" },
    { label: "Accepted", value: applications.filter(a => a.status === "accepted").length, icon: CheckCircle, color: "from-emerald-500 to-teal-600" },
    { label: "Pending Review", value: applications.filter(a => a.status === "pending").length, icon: Clock, color: "from-amber-500 to-orange-600" },
  ];

  return (
    <div className="space-y-6 pb-24">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-heading text-3xl font-bold">Employer Dashboard</h1>
          <p className="text-muted-foreground mt-1">Welcome back, {user?.company_name || user?.full_name}</p>
        </div>
        <Link to="/employer/post-job">
          <Button className="gradient-primary text-white rounded-xl gap-2 shadow-lg shadow-primary/25">
            <Plus className="w-4 h-4" /> Post Job
          </Button>
        </Link>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((s, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05 }}
            className="p-5 bg-card rounded-2xl border border-border/50"
          >
            <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${s.color} flex items-center justify-center mb-3`}>
              <s.icon className="w-5 h-5 text-white" />
            </div>
            <div className="font-heading font-bold text-3xl">{s.value}</div>
            <div className="text-sm text-muted-foreground mt-0.5">{s.label}</div>
          </motion.div>
        ))}
      </div>

      <Tabs defaultValue="jobs">
        <TabsList className="rounded-xl w-full grid grid-cols-2">
          <TabsTrigger value="jobs" className="rounded-lg">My Jobs ({jobs.length})</TabsTrigger>
          <TabsTrigger value="applicants" className="rounded-lg">All Applicants ({applications.length})</TabsTrigger>
        </TabsList>

        {/* Jobs Tab */}
        <TabsContent value="jobs" className="space-y-3 mt-4">
          {jobs.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              No jobs posted yet.{" "}
              <Link to="/employer/post-job" className="text-primary hover:underline">Post your first job →</Link>
            </div>
          ) : (
            jobs.map((job, i) => (
              <motion.div
                key={job.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.04 }}
                className="flex items-center gap-4 p-4 bg-card rounded-2xl border border-border/50 hover:shadow-md transition-all"
              >
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center text-white font-bold shrink-0">
                  {job.title?.[0]}
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-heading font-semibold truncate">{job.title}</h3>
                  <div className="flex items-center gap-3 text-xs text-muted-foreground mt-0.5">
                    <span>{job.location}</span>
                    <span>•</span>
                    <span>{job.job_type}</span>
                    <span>•</span>
                    <span className="flex items-center gap-1"><Users className="w-3 h-3" /> {job.applicant_count || 0}</span>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Badge variant="outline" className={job.status === "active" ? "border-emerald-300 text-emerald-600" : "text-muted-foreground"}>
                    {job.status}
                  </Badge>
                  <Button size="sm" variant="ghost" className="rounded-xl" onClick={() => handleViewApplicants(job)}>
                    <Eye className="w-4 h-4 mr-1" /> View
                  </Button>
                </div>
              </motion.div>
            ))
          )}
        </TabsContent>

        {/* All Applicants Tab */}
        <TabsContent value="applicants" className="space-y-3 mt-4">
          {applications.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">No applicants yet</div>
          ) : (
            applications.map((app, i) => (
              <motion.div
                key={app.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.04 }}
                className="flex items-center gap-4 p-4 bg-card rounded-2xl border border-border/50"
              >
                <div className="w-11 h-11 rounded-xl gradient-primary flex items-center justify-center text-white font-bold text-sm shrink-0">
                  {app.applicant_name?.[0] || "?"}
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-medium text-sm">{app.applicant_name}</h3>
                  <p className="text-xs text-muted-foreground truncate">{app.job_title}</p>
                  <p className="text-xs text-muted-foreground">{moment(app.created_date).fromNow()}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0 flex-wrap justify-end">
                  <Badge className={`${statusColors[app.status]} text-xs border`}>{app.status}</Badge>
                  {app.status === "pending" && (
                    <>
                      <Button size="sm" className="h-7 rounded-lg bg-emerald-500 hover:bg-emerald-600 text-white text-xs" onClick={() => handleUpdateStatus(app.id, "accepted", app.applicant_email, app.job_title)}>
                        <CheckCircle className="w-3 h-3 mr-1" /> Accept
                      </Button>
                      <Button size="sm" variant="outline" className="h-7 rounded-lg text-red-600 border-red-300 hover:bg-red-50 text-xs" onClick={() => handleUpdateStatus(app.id, "rejected", app.applicant_email, app.job_title)}>
                        <XCircle className="w-3 h-3 mr-1" /> Reject
                      </Button>
                    </>
                  )}
                  <Button size="sm" variant="ghost" className="h-7 rounded-lg" onClick={() => handleChat(app)}>
                    <MessageCircle className="w-3.5 h-3.5" />
                  </Button>
                </div>
              </motion.div>
            ))
          )}
        </TabsContent>
      </Tabs>

      {/* Applicants Dialog */}
      <Dialog open={!!selectedJob} onOpenChange={() => setSelectedJob(null)}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>{selectedJob?.title} — Applicants</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 max-h-[32rem] overflow-y-auto pr-1">
            {jobApplicants.length === 0 ? (
              <p className="text-center text-muted-foreground py-6">No applicants yet</p>
            ) : (
              jobApplicants.map(app => (
                <div key={app.id} className="p-4 rounded-2xl bg-secondary/40 border border-border/50 space-y-3">
                  {/* Header */}
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-xl gradient-primary flex items-center justify-center text-white text-sm font-bold shrink-0">
                      {app.applicant_name?.[0]}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="font-jakarta font-semibold text-sm">{app.applicant_name}</p>
                        {app.applicant_verified && (
                          <span className="flex items-center gap-1 text-[10px] font-bold bg-emerald-500/10 text-emerald-600 border border-emerald-200 px-2 py-0.5 rounded-full">
                            <Shield className="w-2.5 h-2.5" /> ID Verified
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground">{app.applicant_email}</p>
                      <div className="flex flex-wrap gap-x-3 gap-y-0.5 mt-0.5">
                        {app.applicant_phone && <span className="flex items-center gap-1 text-xs text-muted-foreground"><Phone className="w-3 h-3" />{app.applicant_phone}</span>}
                        {app.applicant_location && <span className="flex items-center gap-1 text-xs text-muted-foreground"><MapPin className="w-3 h-3" />{app.applicant_location}</span>}
                      </div>
                    </div>
                    <Badge className={statusColors[app.status] + " text-xs border"}>{app.status}</Badge>
                  </div>

                  {/* Skills */}
                  {app.applicant_skills && app.applicant_skills.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {app.applicant_skills.map(s => (
                        <span key={s} className="text-[10px] bg-blue-500/10 text-blue-700 border border-blue-200 px-2 py-0.5 rounded-full font-medium">{s}</span>
                      ))}
                    </div>
                  )}

                  {/* Bio */}
                  {app.applicant_bio && (
                    <p className="text-xs text-muted-foreground bg-background/60 rounded-xl p-2.5 border border-border/40">"{app.applicant_bio}"</p>
                  )}

                  {/* Cover note */}
                  {app.cover_note && (
                    <div className="bg-blue-50 dark:bg-blue-900/20 rounded-xl p-2.5 border border-blue-200 dark:border-blue-900">
                      <p className="text-xs font-medium text-blue-700 dark:text-blue-400 mb-0.5">Cover Note:</p>
                      <p className="text-xs text-muted-foreground">{app.cover_note}</p>
                    </div>
                  )}

                  {app.employer_notes && (
                    <div className="bg-amber-50 dark:bg-amber-900/20 rounded-xl p-2.5 border border-amber-200 dark:border-amber-900">
                      <p className="text-xs font-semibold text-amber-700 dark:text-amber-400 mb-0.5">Your Notes</p>
                      <p className="text-xs text-muted-foreground">{app.employer_notes}</p>
                    </div>
                  )}
                  {app.status === "interview" && app.interview_date && (
                    <div className="flex items-center gap-2 text-xs bg-sky-500/10 text-sky-700 border border-sky-200 rounded-xl px-3 py-2">
                      <CalendarCheck className="w-3.5 h-3.5" />
                      <span>Interview: {app.interview_date}{app.interview_location ? " at " + app.interview_location : ""}</span>
                    </div>
                  )}
                  {/* Actions */}
                  <div className="flex gap-1.5 flex-wrap">
                    {app.applicant_resume_url && (
                      <a href={app.applicant_resume_url} target="_blank" rel="noreferrer">
                        <Button size="sm" variant="outline" className="h-7 rounded-lg text-xs gap-1"><FileText className="w-3 h-3" /> Resume</Button>
                      </a>
                    )}
                    {(app.status === "pending" || app.status === "reviewed") && (
                      <Button size="sm" className="h-7 rounded-lg bg-purple-500 hover:bg-purple-600 text-white text-xs gap-1" onClick={() => handleShortlist(app)}>
                        <UserCheck className="w-3 h-3" /> Shortlist
                      </Button>
                    )}
                    {(app.status === "shortlisted" || app.status === "pending") && (
                      <Button size="sm" className="h-7 rounded-lg bg-sky-500 hover:bg-sky-600 text-white text-xs gap-1" onClick={() => { setInterviewApp(app); setSelectedJob(null); }}>
                        <CalendarCheck className="w-3 h-3" /> Interview
                      </Button>
                    )}
                    {!['accepted','rejected','withdrawn'].includes(app.status) && (
                      <>
                        <Button size="sm" className="h-7 rounded-lg bg-emerald-500 hover:bg-emerald-600 text-white text-xs gap-1" onClick={() => handleUpdateStatus(app.id, "accepted", app.applicant_email, app.job_title)}>
                          <CheckCircle className="w-3 h-3" /> Accept
                        </Button>
                        <Button size="sm" variant="outline" className="h-7 rounded-lg text-red-600 border-red-300 text-xs gap-1" onClick={() => handleUpdateStatus(app.id, "rejected", app.applicant_email, app.job_title)}>
                          <XCircle className="w-3 h-3" /> Reject
                        </Button>
                      </>
                    )}
                    <Button size="sm" variant="outline" className="h-7 rounded-lg text-xs gap-1" onClick={() => { setNoteApp(app); setNoteText(app.employer_notes || ""); setSelectedJob(null); }}>
                      <StickyNote className="w-3 h-3" /> Note
                    </Button>
                    <Button size="sm" variant="outline" className="h-7 rounded-lg text-xs gap-1" onClick={() => { setSelectedJob(null); handleChat(app); }}>
                      <MessageCircle className="w-3.5 h-3.5" /> Message
                    </Button>
                  </div>
                </div>
              ))
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Interview Schedule Dialog */}
      <Dialog open={!!interviewApp} onOpenChange={() => setInterviewApp(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>Schedule Interview</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">Scheduling for <strong>{interviewApp?.applicant_name}</strong></p>
            <div>
              <label className="text-xs font-medium text-muted-foreground mb-1 block">Date and Time</label>
              <Input type="datetime-local" value={interviewDate} onChange={e => setInterviewDate(e.target.value)} className="rounded-xl" />
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground mb-1 block">Location or Meeting Link</label>
              <Input placeholder="e.g. Office or Google Meet link" value={interviewLocation} onChange={e => setInterviewLocation(e.target.value)} className="rounded-xl" />
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground mb-1 block">Notes for Candidate</label>
              <Textarea placeholder="What to bring, dress code, etc." value={interviewNotes} onChange={e => setInterviewNotes(e.target.value)} className="rounded-xl" rows={3} />
            </div>
            <Button onClick={handleScheduleInterview} disabled={!interviewDate} className="w-full gradient-primary text-white rounded-xl gap-2">
              <CalendarCheck className="w-4 h-4" /> Confirm and Notify Applicant
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Employer Notes Dialog */}
      <Dialog open={!!noteApp} onOpenChange={() => setNoteApp(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>Private Notes</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">Notes for {noteApp?.applicant_name} (only you can see this)</p>
            <Textarea placeholder="Add private notes about this applicant..." value={noteText} onChange={e => setNoteText(e.target.value)} className="rounded-xl" rows={5} />
            <Button onClick={handleSaveNote} className="w-full gradient-primary text-white rounded-xl">Save Notes</Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Chat Dialog */}
      <Dialog open={!!chatApp} onOpenChange={() => setChatApp(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Message {chatApp?.applicant_name}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <p className="text-xs text-muted-foreground">Re: {chatApp?.job_title}</p>
            <textarea
              value={chatMsg}
              onChange={(e) => setChatMsg(e.target.value)}
              placeholder="Type your message..."
              rows={4}
              className="w-full rounded-xl border border-input bg-background px-3 py-2 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-ring"
            />
            <Button onClick={sendChatMessage} disabled={!chatMsg.trim()} className="w-full gradient-primary text-white rounded-xl">
              Send Message
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}