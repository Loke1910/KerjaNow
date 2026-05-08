const db = globalThis.__B44_DB__ || { auth:{ isAuthenticated: async()=>false, me: async()=>null }, entities:new Proxy({}, { get:()=>({ filter:async()=>[], get:async()=>null, create:async()=>({}), update:async()=>({}), delete:async()=>({}) }) }), integrations:{ Core:{ UploadFile:async()=>({ file_url:'' }) } } };

import { useState, useEffect } from "react";
import { Link } from "react-router-dom";

import { motion } from "framer-motion";
import { Search, Trophy, TrendingUp, Users, Briefcase, Star, ArrowRight, MapPin, Sparkles, Shield, ChevronRight, CalendarCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import JobCard from "../components/JobCard";

const categories = [
  { label: "F&B", icon: "🍜", color: "from-orange-400 to-red-500", count: null },
  { label: "Technology", icon: "💻", color: "from-violet-500 to-purple-600", count: null },
  { label: "Retail", icon: "🛍️", color: "from-blue-400 to-cyan-500", count: null },
  { label: "Office", icon: "🏢", color: "from-slate-500 to-slate-700", count: null },
  { label: "Healthcare", icon: "🏥", color: "from-emerald-400 to-teal-600", count: null },
  { label: "Education", icon: "📚", color: "from-amber-400 to-orange-500", count: null },
  { label: "Creative", icon: "🎨", color: "from-pink-400 to-rose-500", count: null },
  { label: "Logistics", icon: "🚚", color: "from-indigo-400 to-blue-600", count: null },
];

export default function Home() {
  const [user, setUser] = useState(null);
  const [jobs, setJobs] = useState([]);
  const [bookmarks, setBookmarks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [stats, setStats] = useState({ jobs: 0, users: 0, placed: 0 });
  const [categoryMap, setCategoryMap] = useState({});

  useEffect(() => {
    const load = async () => {
      const me = await db.auth.me();
      setUser(me);
      const allJobs = await db.entities.Job.filter({ status: "active" }, "-created_date", 50);
      setJobs(allJobs);
      const bm = await db.entities.Bookmark.filter({ user_email: me.email });
      setBookmarks(bm.map(b => b.job_id));
      const catCounts = {};
      allJobs.forEach(j => { catCounts[j.category] = (catCounts[j.category] || 0) + 1; });
      setCategoryMap(catCounts);
      setStats({ jobs: allJobs.length, users: 240, placed: 89 });
      setLoading(false);
    };
    load();
  }, []);

  const handleBookmark = async (jobId) => {
    if (bookmarks.includes(jobId)) {
      const bm = await db.entities.Bookmark.filter({ job_id: jobId, user_email: user.email });
      if (bm.length) await db.entities.Bookmark.delete(bm[0].id);
      setBookmarks(prev => prev.filter(id => id !== jobId));
    } else {
      const job = jobs.find(j => j.id === jobId);
      await db.entities.Bookmark.create({ job_id: jobId, user_email: user.email, job_title: job?.title, company_name: job?.company_name });
      setBookmarks(prev => [...prev, jobId]);
    }
  };

  const urgentJobs = jobs.filter(j => j.tags?.includes("Urgent")).slice(0, 3);
  const featuredJobs = jobs.filter(j => j.trust_score >= 7).slice(0, 6);
  const displayJobs = featuredJobs.length >= 3 ? featuredJobs : jobs.slice(0, 6);

  // Smart matching algorithm
  const getMatchScore = (job) => {
    let score = 0;
    const u = user || {};
    if (u.desired_categories && u.desired_categories.includes(job.category)) score += 35;
    if (u.desired_job_type && u.desired_job_type === job.job_type) score += 25;
    if (u.location && job.location === u.location) score += 20;
    if (u.expected_salary && job.salary_min >= u.expected_salary * 0.8) score += 15;
    if (u.skills && Array.isArray(u.skills)) {
      const desc = (job.description + " " + (job.requirements || "")).toLowerCase();
      u.skills.forEach(skill => { if (desc.includes(skill.toLowerCase())) score += 5; });
    }
    return Math.min(score, 99);
  };

  const matchedJobs = jobs
    .map(j => ({ ...j, matchScore: getMatchScore(j) }))
    .filter(j => j.matchScore >= 20)
    .sort((a, b) => b.matchScore - a.matchScore)
    .slice(0, 6);

  const hasCareerProfile = user?.desired_categories?.length > 0 || user?.desired_job_type || user?.skills?.length > 0;

  const filteredSearch = search
    ? jobs.filter(j => j.title?.toLowerCase().includes(search.toLowerCase()) || j.company_name?.toLowerCase().includes(search.toLowerCase())).slice(0, 6)
    : null;

  const isEmployer = user?.role === "employer";

  return (
    <div className="space-y-12 pb-8">
      {/* HERO */}
      <section className="relative overflow-hidden rounded-3xl gradient-primary p-8 sm:p-12 text-white">
        {/* Background decoration */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute -top-20 -right-20 w-64 h-64 rounded-full bg-white/10 blur-3xl" />
          <div className="absolute -bottom-10 -left-10 w-48 h-48 rounded-full bg-white/10 blur-2xl" />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 rounded-full bg-white/5 blur-3xl" />
          <div className="absolute inset-0 opacity-10" style={{ backgroundImage: "radial-gradient(circle, white 1px, transparent 1px)", backgroundSize: "30px 30px" }} />
        </div>

        <div className="relative z-10 max-w-2xl">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
            <div className="inline-flex items-center gap-2 bg-white/15 backdrop-blur-sm rounded-full px-4 py-1.5 text-sm font-medium mb-6 border border-white/20">
              <Sparkles className="w-3.5 h-3.5 text-amber-300" />
              <span>Malaysia's #1 Job Platform</span>
            </div>
            <h1 className="font-jakarta font-extrabold text-3xl sm:text-4xl lg:text-5xl leading-tight mb-4">
              Find Your Dream Job<br />
              <span className="text-amber-300">Faster Than Ever</span>
            </h1>
            <p className="text-white/80 text-base sm:text-lg mb-8 max-w-lg">
              Swipe through thousands of jobs, apply in seconds, and get hired by top Malaysian companies.
            </p>

            {/* Search bar */}
            <div className="flex gap-2 max-w-lg">
              <div className="relative flex-1">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                <Input
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  placeholder="Search jobs, companies..."
                  className="pl-12 h-13 rounded-xl bg-white text-foreground border-0 shadow-xl text-base h-12"
                />
              </div>
              <Link to="/jobs">
                <Button className="h-12 px-6 rounded-xl bg-white text-violet-700 hover:bg-white/90 font-semibold font-jakarta shadow-xl">
                  Search
                </Button>
              </Link>
            </div>
          </motion.div>
        </div>

        {/* Stats row */}
        <motion.div
          initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3, duration: 0.5 }}
          className="relative z-10 flex flex-wrap gap-6 mt-10"
        >
          {[
            { label: "Active Jobs", value: stats.jobs + "+", icon: Briefcase },
            { label: "Companies", value: "120+", icon: Shield },
            { label: "Placed This Month", value: stats.placed + "+", icon: TrendingUp },
          ].map((s, i) => (
            <div key={i} className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center border border-white/20">
                <s.icon className="w-5 h-5" />
              </div>
              <div>
                <p className="font-jakarta font-extrabold text-xl leading-none">{s.value}</p>
                <p className="text-white/70 text-xs mt-0.5">{s.label}</p>
              </div>
            </div>
          ))}
        </motion.div>
      </section>

      {/* Search Results */}
      {filteredSearch && (
        <section className="space-y-4">
          <h2 className="font-jakarta font-bold text-xl">Results for "{search}"</h2>
          {filteredSearch.length === 0 ? (
            <p className="text-muted-foreground text-sm py-6 text-center">No jobs found. <Link to="/jobs" className="text-primary underline">Try advanced search</Link></p>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredSearch.map((job, i) => <JobCard key={job.id} job={job} index={i} isBookmarked={bookmarks.includes(job.id)} onBookmark={handleBookmark} />)}
            </div>
          )}
        </section>
      )}

      {!filteredSearch && (
        <>
          {/* Quick Actions */}
          <section className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { label: "AI Coach", desc: "Career advice", icon: Sparkles, to: "/coach", gradient: "from-violet-500 to-purple-600" },
              { label: "Browse All", desc: `${stats.jobs}+ listings`, icon: Search, to: "/jobs", gradient: "from-blue-500 to-cyan-600" },
              { label: "My Applications", desc: "Track status", icon: Briefcase, to: "/applications", gradient: "from-emerald-500 to-teal-600" },
              { label: "Saved Jobs", desc: "Your shortlist", icon: Star, to: "/bookmarks", gradient: "from-amber-500 to-orange-500" },
            ].map((item, i) => (
              <motion.div key={i} initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: i * 0.07 }}>
                <Link to={item.to}>
                  <div className="group p-4 rounded-2xl bg-card border border-border/60 hover:border-primary/30 transition-all hover:shadow-lg hover:shadow-primary/10 cursor-pointer">
                    <div className={"w-10 h-10 rounded-xl bg-gradient-to-br " + item.gradient + " flex items-center justify-center mb-3 group-hover:scale-110 transition-transform"}>
                      <item.icon className="w-5 h-5 text-white" />
                    </div>
                    <p className="font-jakarta font-bold text-sm">{item.label}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">{item.desc}</p>
                  </div>
                </Link>
              </motion.div>
            ))}
          </section>

          {/* Categories */}
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-jakarta font-bold text-2xl">Browse by Category</h2>
                <p className="text-muted-foreground text-sm mt-0.5">Find jobs in your field</p>
              </div>
              <Link to="/jobs" className="text-sm text-primary font-medium flex items-center gap-1 hover:underline">
                All <ChevronRight className="w-4 h-4" />
              </Link>
            </div>
            <div className="grid grid-cols-4 sm:grid-cols-8 gap-3">
              {categories.map((cat, i) => (
                <motion.div key={cat.label} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}>
                  <Link to={"/jobs?category=" + cat.label}>
                    <div className="flex flex-col items-center gap-2 p-3 rounded-2xl bg-card border border-border/60 hover:border-primary/30 hover:shadow-md hover:shadow-primary/10 transition-all cursor-pointer group">
                      <div className={"w-10 h-10 rounded-xl bg-gradient-to-br " + cat.color + " flex items-center justify-center text-xl group-hover:scale-110 transition-transform shadow-sm"}>
                        {cat.icon}
                      </div>
                      <span className="text-[10px] font-semibold font-jakarta text-center text-muted-foreground group-hover:text-foreground transition-colors leading-tight">{cat.label}</span>
                      {categoryMap[cat.label] > 0 && (
                        <span className="text-[9px] text-primary font-bold">{categoryMap[cat.label]} jobs</span>
                      )}
                    </div>
                  </Link>
                </motion.div>
              ))}
            </div>
          </section>

          {/* AI Job Matches */}
          {hasCareerProfile && matchedJobs.length > 0 && (
            <section className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-blue-500 animate-pulse" />
                    <h2 className="font-jakarta font-bold text-2xl">Matched For You</h2>
                  </div>
                  <p className="text-muted-foreground text-sm mt-0.5">Based on your career preferences</p>
                </div>
                <Link to="/profile" className="text-sm text-primary font-medium flex items-center gap-1 hover:underline">
                  Edit Preferences <ChevronRight className="w-4 h-4" />
                </Link>
              </div>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {matchedJobs.map((job, i) => (
                  <div key={job.id} className="relative">
                    <div className="absolute -top-2 -right-2 z-20 bg-blue-600 text-white text-[10px] font-bold px-2 py-1 rounded-full shadow">
                      {job.matchScore}% Match
                    </div>
                    <JobCard job={job} index={i} isBookmarked={bookmarks.includes(job.id)} onBookmark={handleBookmark} />
                  </div>
                ))}
              </div>
            </section>
          )}

          {!hasCareerProfile && (
            <section>
              <div className="rounded-2xl border border-dashed border-blue-300 dark:border-blue-800 bg-blue-50/50 dark:bg-blue-900/10 p-6 flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl gradient-primary flex items-center justify-center shrink-0">
                  <Sparkles className="w-6 h-6 text-white" />
                </div>
                <div className="flex-1">
                  <p className="font-jakarta font-bold text-sm">Get Personalised Job Matches</p>
                  <p className="text-xs text-muted-foreground mt-0.5">Set your career preferences to see jobs matched for you.</p>
                </div>
                <Link to="/profile">
                  <Button size="sm" className="gradient-primary text-white rounded-xl shrink-0">Set Up</Button>
                </Link>
              </div>
            </section>
          )}

          {/* Urgent Jobs */}
          {urgentJobs.length > 0 && (
            <section className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
                  <h2 className="font-jakarta font-bold text-2xl">Urgent Hiring</h2>
                </div>
                <Link to="/jobs" className="text-sm text-primary font-medium flex items-center gap-1 hover:underline">
                  See all <ChevronRight className="w-4 h-4" />
                </Link>
              </div>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {urgentJobs.map((job, i) => (
                  <JobCard key={job.id} job={job} index={i} isBookmarked={bookmarks.includes(job.id)} onBookmark={handleBookmark} />
                ))}
              </div>
            </section>
          )}

          {/* Featured Jobs */}
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-jakarta font-bold text-2xl">Featured Jobs</h2>
                <p className="text-muted-foreground text-sm mt-0.5">Top-rated opportunities</p>
              </div>
              <Link to="/jobs" className="text-sm text-primary font-medium flex items-center gap-1 hover:underline">
                View all <ChevronRight className="w-4 h-4" />
              </Link>
            </div>
            {loading ? (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {[1, 2, 3, 4, 5, 6].map(i => (
                  <div key={i} className="h-64 rounded-2xl bg-secondary/50 shimmer" />
                ))}
              </div>
            ) : displayJobs.length === 0 ? (
              <div className="text-center py-16 rounded-2xl bg-card border border-dashed border-border">
                <Briefcase className="w-12 h-12 text-muted-foreground mx-auto mb-3 opacity-50" />
                <p className="font-jakarta font-semibold text-muted-foreground">No jobs yet</p>
                <p className="text-sm text-muted-foreground mt-1">Check back soon!</p>
              </div>
            ) : (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {displayJobs.map((job, i) => (
                  <JobCard key={job.id} job={job} index={i} isBookmarked={bookmarks.includes(job.id)} onBookmark={handleBookmark} />
                ))}
              </div>
            )}
          </section>

          {/* Employer CTA */}
          {!isEmployer && (
            <section>
              <div className="rounded-3xl border border-dashed border-border p-8 text-center space-y-4 bg-card">
                <div className="w-14 h-14 rounded-2xl gradient-primary flex items-center justify-center mx-auto glow-primary animate-pulse-glow">
                  <Briefcase className="w-7 h-7 text-white" />
                </div>
                <div>
                  <h3 className="font-jakarta font-bold text-xl">Are You an Employer?</h3>
                  <p className="text-muted-foreground text-sm mt-1 max-w-sm mx-auto">Post jobs for free and reach thousands of qualified candidates across Malaysia.</p>
                </div>
                <Link to="/profile">
                  <Button className="gradient-primary text-white rounded-xl font-semibold font-jakarta shadow-lg shadow-violet-500/25">
                    Register as Employer <ArrowRight className="w-4 h-4 ml-1" />
                  </Button>
                </Link>
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}