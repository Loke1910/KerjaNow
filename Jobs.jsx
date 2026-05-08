const db = globalThis.__B44_DB__ || { auth:{ isAuthenticated: async()=>false, me: async()=>null }, entities:new Proxy({}, { get:()=>({ filter:async()=>[], get:async()=>null, create:async()=>({}), update:async()=>({}), delete:async()=>({}) }) }), integrations:{ Core:{ UploadFile:async()=>({ file_url:'' }) } } };

import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";

import { motion } from "framer-motion";
import {
  Briefcase, MapPin, DollarSign, Tag, FileText,
  Loader2, ArrowLeft, Zap, Shield, AlertCircle
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";

const locations = ["Kuala Lumpur", "Petaling Jaya", "Shah Alam", "Johor Bahru", "Penang", "Ipoh", "Melaka", "Kota Kinabalu", "Kuching", "Cyberjaya", "Putrajaya"];
const jobTypes = ["Full-time", "Part-time", "Internship", "Contract", "Freelance"];
const categories = ["F&B", "Retail", "Office", "Technology", "Healthcare", "Education", "Logistics", "Construction", "Creative", "Customer Service", "Other"];
const salaryTypes = ["Monthly", "Hourly", "Daily", "Annual"];
const allTags = ["Urgent", "High Pay", "No Experience", "Remote", "Flexible Hours", "Training Provided", "Fresh Grad Welcome"];

const MAX_POSTS_PER_DAY = 5;

export default function PostJob() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [form, setForm] = useState({
    title: "", location: "", job_type: "", category: "",
    salary_min: "", salary_max: "", salary_type: "Monthly",
    description: "", requirements: "", benefits: "",
    image_url: "", tags: [],
  });

  useEffect(() => {
    const load = async () => {
      const me = await db.auth.me();
      setUser(me);
      setLoading(false);
    };
    load();
  }, []);

  const set = (key, val) => setForm(prev => ({ ...prev, [key]: val }));

  const toggleTag = (tag) => {
    setForm(prev => ({
      ...prev,
      tags: prev.tags.includes(tag) ? prev.tags.filter(t => t !== tag) : [...prev.tags, tag]
    }));
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setUploading(true);
    const { file_url } = await db.integrations.Core.UploadFile({ file });
    set("image_url", file_url);
    setUploading(false);
    toast.success("Image uploaded!");
  };

  const calcTrustScore = () => {
    let score = 0;
    if (user?.employer_verified === "approved") score += 4;
    if (form.description.length > 100) score += 2;
    if (form.requirements) score += 1;
    if (form.benefits) score += 1;
    if (form.image_url) score += 1;
    if (form.salary_max) score += 1;
    return Math.min(score, 10);
  };

  const handleSubmit = async () => {
    if (!form.title || !form.location || !form.job_type || !form.category || !form.salary_min || !form.description) {
      toast.error("Please fill in all required fields");
      return;
    }
    const today = new Date().toDateString();
    if (user?.last_post_date === today && (user?.daily_post_count || 0) >= MAX_POSTS_PER_DAY) {
      toast.error(`Daily post limit reached (${MAX_POSTS_PER_DAY} posts/day)`);
      return;
    }
    setSubmitting(true);
    const trustScore = calcTrustScore();
    await db.entities.Job.create({
      ...form,
      salary_min: parseFloat(form.salary_min),
      salary_max: form.salary_max ? parseFloat(form.salary_max) : null,
      employer_email: user.email,
      employer_verified: user.employer_verified === "approved",
      company_name: user.company_name || user.full_name,
      company_logo: user.company_logo_url,
      trust_score: trustScore,
      status: "active",
      applicant_count: 0,
    });
    const newCount = (user?.daily_post_count || 0) + 1;
    await db.auth.updateMe({ daily_post_count: newCount, last_post_date: today });
    setSubmitting(false);
    toast.success("Job posted successfully!", { description: `Trust Score: ${trustScore}/10` });
    navigate("/employer/dashboard");
  };

  if (loading) return <div className="flex items-center justify-center h-64"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>;

  if (user?.employer_verified !== "approved") {
    return (
      <div className="max-w-xl mx-auto text-center py-16 space-y-4">
        <div className="w-20 h-20 rounded-3xl bg-amber-500/10 flex items-center justify-center mx-auto">
          <AlertCircle className="w-10 h-10 text-amber-600" />
        </div>
        <h2 className="font-heading text-2xl font-bold">Verification Required</h2>
        <p className="text-muted-foreground">You must be a verified employer to post jobs. Complete your company profile first.</p>
        <Button onClick={() => navigate("/profile")} className="gradient-primary text-white rounded-xl">Go to Profile</Button>
      </div>
    );
  }

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="max-w-2xl mx-auto pb-24 space-y-6">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" className="rounded-xl" onClick={() => navigate(-1)}>
          <ArrowLeft className="w-5 h-5" />
        </Button>
        <div>
          <h1 className="font-heading text-2xl font-bold">Post a Job</h1>
          <p className="text-muted-foreground text-sm">Find the perfect candidate</p>
        </div>
      </div>

      {/* Trust Score Preview */}
      <div className="flex items-center gap-3 p-4 bg-card rounded-2xl border border-border/50">
        <div className="w-10 h-10 rounded-xl bg-amber-500/10 flex items-center justify-center shrink-0">
          <Zap className="w-5 h-5 text-amber-600" />
        </div>
        <div className="flex-1">
          <p className="text-sm font-medium">Estimated Trust Score</p>
          <div className="flex items-center gap-2 mt-1">
            <div className="flex-1 h-2 bg-secondary rounded-full overflow-hidden">
              <div className="h-full gradient-primary rounded-full transition-all duration-300" style={{ width: `${calcTrustScore() * 10}%` }} />
            </div>
            <span className="text-sm font-bold">{calcTrustScore()}/10</span>
          </div>
        </div>
        <p className="text-xs text-muted-foreground max-w-[160px]">Higher trust = more applicants</p>
      </div>

      {/* Job Details */}
      <div className="bg-card rounded-2xl border border-border/50 p-6 space-y-5">
        <h3 className="font-heading font-bold flex items-center gap-2">
          <Briefcase className="w-5 h-5 text-primary" /> Job Details
        </h3>
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-muted-foreground">Job Title *</label>
          <Input value={form.title} onChange={(e) => set("title", e.target.value)} placeholder="e.g. Barista, Software Engineer" className="rounded-xl" />
        </div>
        <div className="grid sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground flex items-center gap-1"><MapPin className="w-3 h-3" /> Location *</label>
            <Select value={form.location} onValueChange={(v) => set("location", v)}>
              <SelectTrigger className="rounded-xl"><SelectValue placeholder="Select location" /></SelectTrigger>
              <SelectContent>{locations.map(l => <SelectItem key={l} value={l}>{l}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">Job Type *</label>
            <Select value={form.job_type} onValueChange={(v) => set("job_type", v)}>
              <SelectTrigger className="rounded-xl"><SelectValue placeholder="Select type" /></SelectTrigger>
              <SelectContent>{jobTypes.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
            </Select>
          </div>
        </div>
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-muted-foreground">Category *</label>
          <Select value={form.category} onValueChange={(v) => set("category", v)}>
            <SelectTrigger className="rounded-xl"><SelectValue placeholder="Select category" /></SelectTrigger>
            <SelectContent>{categories.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <div className="space-y-1.5 col-span-1">
            <label className="text-xs font-medium text-muted-foreground flex items-center gap-1"><DollarSign className="w-3 h-3" /> Min (RM) *</label>
            <Input type="number" value={form.salary_min} onChange={(e) => set("salary_min", e.target.value)} placeholder="1500" className="rounded-xl" />
          </div>
          <div className="space-y-1.5 col-span-1">
            <label className="text-xs font-medium text-muted-foreground">Max (RM)</label>
            <Input type="number" value={form.salary_max} onChange={(e) => set("salary_max", e.target.value)} placeholder="Optional" className="rounded-xl" />
          </div>
          <div className="space-y-1.5 col-span-1">
            <label className="text-xs font-medium text-muted-foreground">Period</label>
            <Select value={form.salary_type} onValueChange={(v) => set("salary_type", v)}>
              <SelectTrigger className="rounded-xl"><SelectValue /></SelectTrigger>
              <SelectContent>{salaryTypes.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
            </Select>
          </div>
        </div>
      </div>

      {/* Description */}
      <div className="bg-card rounded-2xl border border-border/50 p-6 space-y-5">
        <h3 className="font-heading font-bold flex items-center gap-2">
          <FileText className="w-5 h-5 text-primary" /> Description
        </h3>
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-muted-foreground">Job Description *</label>
          <Textarea value={form.description} onChange={(e) => set("description", e.target.value)} placeholder="Describe the role, responsibilities..." rows={5} className="rounded-xl" />
        </div>
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-muted-foreground">Requirements (boosts trust score)</label>
          <Textarea value={form.requirements} onChange={(e) => set("requirements", e.target.value)} placeholder="What qualifications do you need?" rows={3} className="rounded-xl" />
        </div>
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-muted-foreground">Benefits (boosts trust score)</label>
          <Textarea value={form.benefits} onChange={(e) => set("benefits", e.target.value)} placeholder="EPF, SOCSO, allowances, flexible hours..." rows={3} className="rounded-xl" />
        </div>
      </div>

      {/* Tags and Image */}
      <div className="bg-card rounded-2xl border border-border/50 p-6 space-y-5">
        <h3 className="font-heading font-bold flex items-center gap-2">
          <Tag className="w-5 h-5 text-primary" /> Tags and Image
        </h3>
        <div className="space-y-2">
          <label className="text-xs font-medium text-muted-foreground">Job Tags</label>
          <div className="flex flex-wrap gap-2">
            {allTags.map(tag => (
              <button
                key={tag}
                onClick={() => toggleTag(tag)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-all ${
                  form.tags.includes(tag)
                    ? "gradient-primary text-white border-transparent shadow-md shadow-primary/20"
                    : "bg-secondary border-border/50 text-muted-foreground hover:border-primary/50"
                }`}
              >
                {tag}
              </button>
            ))}
          </div>
        </div>
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-muted-foreground">Cover Image (boosts trust score)</label>
          <div className="flex items-center gap-3">
            <Input type="file" accept="image/*" onChange={handleImageUpload} className="rounded-xl" />
            {uploading && <Loader2 className="w-5 h-5 animate-spin text-primary shrink-0" />}
            {form.image_url && <img src={form.image_url} className="w-12 h-12 rounded-xl object-cover shrink-0" alt="" />}
          </div>
        </div>
      </div>

      <Button
        onClick={handleSubmit}
        disabled={submitting}
        className="w-full gradient-primary text-white rounded-xl text-base font-semibold shadow-lg shadow-primary/25 py-3"
      >
        {submitting ? <Loader2 className="w-5 h-5 animate-spin mr-2" /> : <Shield className="w-5 h-5 mr-2" />}
        Post Job (Trust Score: {calcTrustScore()}/10)
      </Button>
    </motion.div>
  );
}