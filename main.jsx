const db = globalThis.__B44_DB__ || { auth:{ isAuthenticated: async()=>false, me: async()=>null }, entities:new Proxy({}, { get:()=>({ filter:async()=>[], get:async()=>null, create:async()=>({}), update:async()=>({}), delete:async()=>({}) }) }), integrations:{ Core:{ UploadFile:async()=>({ file_url:'' }) } } };

import { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";

import { motion } from "framer-motion";
import { MapPin, Clock, DollarSign, Shield, Star, Users, ArrowLeft, Bookmark, BookmarkCheck, Flag, Briefcase, Loader2, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";

const tagColors = {
  "Urgent": "bg-red-500/10 text-red-600 dark:text-red-400",
  "High Pay": "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
  "No Experience": "bg-blue-500/10 text-blue-600 dark:text-blue-400",
  "Remote": "bg-purple-500/10 text-purple-600 dark:text-purple-400",
  "Flexible Hours": "bg-amber-500/10 text-amber-600 dark:text-amber-400",
  "Training Provided": "bg-cyan-500/10 text-cyan-600 dark:text-cyan-400",
  "Fresh Grad Welcome": "bg-pink-500/10 text-pink-600 dark:text-pink-400",
};

export default function JobDetail() {
  const { jobId } = useParams();
  const [job, setJob] = useState(null);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isBookmarked, setIsBookmarked] = useState(false);
  const [hasApplied, setHasApplied] = useState(false);
  const [applying, setApplying] = useState(false);
  const [coverNote, setCoverNote] = useState("");
  const [applyOpen, setApplyOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState("");
  const [reportDetails, setReportDetails] = useState("");

  useEffect(() => {
    const load = async () => {
      const me = await db.auth.me();
      setUser(me);
      const j = await db.entities.Job.get(jobId);
      setJob(j);
      const bm = await db.entities.Bookmark.filter({ job_id: jobId, user_email: me.email });
      setIsBookmarked(bm.length > 0);
      const apps = await db.entities.Application.filter({ job_id: jobId, applicant_email: me.email });
      setHasApplied(apps.length > 0);
      setLoading(false);
    };
    load();
  }, [jobId]);

  const handleApply = async () => {
    setApplying(true);
    await db.entities.Application.create({
      job_id: job.id,
      job_title: job.title,
      company_name: job.company_name,
      applicant_email: user.email,
      applicant_name: user.full_name,
      applicant_phone: user.phone || "",
      applicant_location: user.location || "",
      applicant_bio: user.bio || "",
      applicant_verified: user.identity_verified || false,
      applicant_resume_url: user.resume_url || "",
      applicant_skills: user.skills || [],
      employer_email: job.employer_email,
      status: "pending",
      cover_note: coverNote,
    });
    await db.entities.Notification.create({
      user_email: user.email,
      title: "Application Sent!",
      message: `You applied for ${job.title} at ${job.company_name}`,
      type: "application_sent",
      related_id: job.id,
    });
    await db.entities.Notification.create({
      user_email: job.employer_email,
      title: "New Applicant!",
      message: `${user.full_name} applied for ${job.title}`,
      type: "application_update",
      related_id: job.id,
    });
    setHasApplied(true);
    setApplying(false);
    setApplyOpen(false);
    toast.success("Application sent!", { description: `${job.title} at ${job.company_name}` });
  };

  const handleBookmark = async () => {
    if (isBookmarked) {
      const bm = await db.entities.Bookmark.filter({ job_id: jobId, user_email: user.email });
      if (bm.length) await db.entities.Bookmark.delete(bm[0].id);
      setIsBookmarked(false);
      toast.success("Removed from saved");
    } else {
      await db.entities.Bookmark.create({ job_id: jobId, user_email: user.email, job_title: job.title, company_name: job.company_name });
      setIsBookmarked(true);
      toast.success("Job saved!");
    }
  };

  const handleReport = async () => {
    await db.entities.Report.create({
      reporter_email: user.email,
      target_type: "job",
      target_id: jobId,
      target_name: job.title,
      reason: reportReason,
      details: reportDetails,
    });
    setReportOpen(false);
    setReportReason("");
    setReportDetails("");
    toast.success("Report submitted", { description: "We'll review this job listing" });
  };

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <Loader2 className="w-8 h-8 animate-spin text-primary" />
    </div>
  );

  if (!job) return <div className="text-center py-16 text-muted-foreground">Job not found</div>;

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="max-w-3xl mx-auto pb-24 space-y-6">
      <Link to="/jobs" className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground text-sm">
        <ArrowLeft className="w-4 h-4" /> Back to jobs
      </Link>

      {job.image_url && (
        <div className="relative h-56 sm:h-72 rounded-3xl overflow-hidden">
          <img src={job.image_url} alt={job.title} className="w-full h-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
        </div>
      )}

      <div className="space-y-4">
        <div className="flex flex-wrap gap-2">
          {job.tags?.map(tag => (
            <span key={tag} className={`px-3 py-1 rounded-full text-xs font-semibold ${tagColors[tag] || "bg-secondary text-secondary-foreground"}`}>
              {tag}
            </span>
          ))}
        </div>

        <h1 className="font-heading text-3xl font-bold">{job.title}</h1>

        <div className="flex items-center gap-3">
          {job.company_logo ? (
            <img src={job.company_logo} alt="" className="w-10 h-10 rounded-xl object-cover" />
          ) : (
            <div className="w-10 h-10 rounded-xl gradient-primary flex items-center justify-center text-white font-bold">
              {job.company_name?.[0]}
            </div>
          )}
          <div>
            <span className="font-medium">{job.company_name}</span>
            {job.employer_verified && (
              <Badge className="ml-2 bg-emerald-500/10 text-emerald-600 border-0 gap-1">
                <Shield className="w-3 h-3" /> Verified
              </Badge>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="p-3 rounded-xl bg-card border border-border/50 flex items-center gap-2">
            <MapPin className="w-4 h-4 text-primary shrink-0" />
            <span className="text-sm">{job.location}</span>
          </div>
          <div className="p-3 rounded-xl bg-card border border-border/50 flex items-center gap-2">
            <Clock className="w-4 h-4 text-primary shrink-0" />
            <span className="text-sm">{job.job_type}</span>
          </div>
          <div className="p-3 rounded-xl bg-card border border-border/50 flex items-center gap-2">
            <Briefcase className="w-4 h-4 text-primary shrink-0" />
            <span className="text-sm">{job.category}</span>
          </div>
          <div className="p-3 rounded-xl bg-accent/10 border border-accent/20 flex items-center gap-2">
            <DollarSign className="w-4 h-4 text-accent shrink-0" />
            <span className="text-sm font-bold">
              RM{job.salary_min?.toLocaleString()}{job.salary_max ? `-${job.salary_max.toLocaleString()}` : ""}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-4 text-sm text-muted-foreground">
          {job.trust_score > 0 && (
            <span className="flex items-center gap-1">
              <Star className="w-4 h-4 text-amber-500 fill-amber-500" />
              Trust {job.trust_score}/10
            </span>
          )}
          <span className="flex items-center gap-1">
            <Users className="w-4 h-4" />
            {job.applicant_count || 0} applied
          </span>
        </div>
      </div>

      <div className="bg-card rounded-2xl border border-border/50 p-6 space-y-4">
        <div>
          <h3 className="font-heading font-bold text-lg mb-2">Description</h3>
          <p className="text-muted-foreground whitespace-pre-wrap">{job.description}</p>
        </div>
        {job.requirements && (
          <div>
            <h3 className="font-heading font-bold text-lg mb-2">Requirements</h3>
            <p className="text-muted-foreground whitespace-pre-wrap">{job.requirements}</p>
          </div>
        )}
        {job.benefits && (
          <div>
            <h3 className="font-heading font-bold text-lg mb-2">Benefits</h3>
            <p className="text-muted-foreground whitespace-pre-wrap">{job.benefits}</p>
          </div>
        )}
      </div>

      <div className="sticky bottom-20 lg:bottom-4 z-40">
        <div className="flex gap-2 p-4 bg-card/80 backdrop-blur-xl rounded-2xl border border-border/50 shadow-xl">
          <Button variant="outline" size="icon" className="rounded-xl shrink-0" onClick={handleBookmark}>
            {isBookmarked ? <BookmarkCheck className="w-5 h-5 text-primary fill-primary" /> : <Bookmark className="w-5 h-5" />}
          </Button>

          <Dialog open={reportOpen} onOpenChange={setReportOpen}>
            <DialogTrigger asChild>
              <Button variant="outline" size="icon" className="rounded-xl shrink-0">
                <Flag className="w-5 h-5" />
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Report Job</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <Select value={reportReason} onValueChange={setReportReason}>
                  <SelectTrigger><SelectValue placeholder="Select reason" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="fake_job">Fake Job</SelectItem>
                    <SelectItem value="scam">Scam</SelectItem>
                    <SelectItem value="inappropriate">Inappropriate</SelectItem>
                    <SelectItem value="misleading">Misleading Info</SelectItem>
                    <SelectItem value="spam">Spam</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>
                <Textarea placeholder="Additional details..." value={reportDetails} onChange={(e) => setReportDetails(e.target.value)} />
                <Button onClick={handleReport} disabled={!reportReason} className="w-full gradient-primary text-white rounded-xl">Submit Report</Button>
              </div>
            </DialogContent>
          </Dialog>

          {hasApplied ? (
            <Button disabled className="flex-1 rounded-xl h-12">
              <Send className="w-4 h-4 mr-2" /> Already Applied
            </Button>
          ) : (
            <Dialog open={applyOpen} onOpenChange={setApplyOpen}>
              <DialogTrigger asChild>
                <Button className="flex-1 gradient-primary text-white rounded-xl h-12 font-semibold text-base shadow-lg shadow-primary/25">
                  <Send className="w-5 h-5 mr-2" /> Quick Apply
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Apply for {job.title}</DialogTitle>
                </DialogHeader>
                <div className="space-y-4">
                  <div className="p-3 rounded-xl bg-secondary/50 text-sm">
                    Applying as <strong>{user?.full_name}</strong> ({user?.email})
                  </div>
                  <Textarea
                    placeholder="Add a cover note (optional)..."
                    value={coverNote}
                    onChange={(e) => setCoverNote(e.target.value)}
                    rows={4}
                  />
                  <Button
                    onClick={handleApply}
                    disabled={applying}
                    className="w-full gradient-primary text-white rounded-xl h-12 font-semibold"
                  >
                    {applying ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Send className="w-4 h-4 mr-2" />}
                    Submit Application
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          )}
        </div>
      </div>
    </motion.div>
  );
}