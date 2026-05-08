import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { MapPin, Clock, DollarSign, Bookmark, BookmarkCheck, Shield, Star, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";

const tagColors = {
  "Urgent": "bg-red-500/10 text-red-600 border-red-200",
  "High Pay": "bg-emerald-500/10 text-emerald-600 border-emerald-200",
  "No Experience": "bg-blue-500/10 text-blue-600 border-blue-200",
  "Remote": "bg-purple-500/10 text-purple-600 border-purple-200",
  "Flexible Hours": "bg-amber-500/10 text-amber-600 border-amber-200",
  "Training Provided": "bg-cyan-500/10 text-cyan-600 border-cyan-200",
  "Fresh Grad Welcome": "bg-pink-500/10 text-pink-600 border-pink-200",
};

const gradients = [
  "from-violet-500 to-purple-600",
  "from-blue-500 to-cyan-600",
  "from-emerald-500 to-teal-600",
  "from-orange-500 to-red-600",
  "from-pink-500 to-rose-600",
  "from-amber-500 to-orange-600",
];

function getGradient(name) {
  if (!name) return gradients[0];
  return gradients[name.charCodeAt(0) % gradients.length];
}

export default function JobCard({ job, index = 0, isBookmarked, onBookmark }) {
  const salary = job.salary_max
    ? "RM" + job.salary_min?.toLocaleString() + " - RM" + job.salary_max?.toLocaleString()
    : "From RM" + job.salary_min?.toLocaleString();

  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.04, type: "spring", stiffness: 200, damping: 20 }}
      className="group relative bg-card rounded-2xl border border-border/60 overflow-hidden card-hover"
    >
      {job.image_url ? (
        <div className="h-40 overflow-hidden relative">
          <img src={job.image_url} alt={job.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
          {job.tags && job.tags[0] && (
            <span className="absolute top-3 left-3 text-[10px] font-bold px-2.5 py-1 rounded-full bg-white/90 text-violet-700 border border-violet-200">
              {job.tags[0]}
            </span>
          )}
        </div>
      ) : (
        <div className={"h-20 bg-gradient-to-br " + getGradient(job.company_name) + " relative overflow-hidden flex items-center px-5"}>
          <div className="absolute inset-0 opacity-20" style={{ backgroundImage: "radial-gradient(circle at 70% 50%, white 1px, transparent 1px)", backgroundSize: "20px 20px" }} />
          {job.tags && job.tags[0] && (
            <span className="absolute top-3 right-3 text-[10px] font-bold px-2.5 py-1 rounded-full bg-white/20 text-white border border-white/30">
              {job.tags[0]}
            </span>
          )}
        </div>
      )}

      <div className="p-4 space-y-3">
        <div className="flex items-start gap-3">
          <div className="shrink-0 -mt-8 relative z-10">
            {job.company_logo ? (
              <img src={job.company_logo} alt="" className="w-12 h-12 rounded-xl object-cover border-2 border-background shadow-md" />
            ) : (
              <div className={"w-12 h-12 rounded-xl bg-gradient-to-br " + getGradient(job.company_name) + " flex items-center justify-center text-white font-bold font-jakarta text-base shadow-md border-2 border-background"}>
                {job.company_name ? job.company_name[0] : "?"}
              </div>
            )}
          </div>
          <div className="flex-1 min-w-0 pt-0.5">
            <h3 className="font-jakarta font-bold text-sm leading-tight line-clamp-2">{job.title}</h3>
            <div className="flex items-center gap-1 mt-0.5">
              <span className="text-xs text-muted-foreground truncate">{job.company_name}</span>
              {job.employer_verified && <Shield className="w-3 h-3 text-emerald-500 shrink-0" />}
            </div>
          </div>
          {onBookmark && (
            <button
              className={"h-8 w-8 rounded-xl flex items-center justify-center shrink-0 transition-all -mr-1 -mt-1 " + (isBookmarked ? "bg-violet-100 text-violet-600" : "text-muted-foreground hover:bg-secondary")}
              onClick={(e) => { e.preventDefault(); onBookmark(job.id); }}
            >
              {isBookmarked ? <BookmarkCheck className="w-4 h-4" /> : <Bookmark className="w-4 h-4" />}
            </button>
          )}
        </div>

        <div className="flex flex-wrap gap-1.5">
          <span className="flex items-center gap-1 text-xs text-muted-foreground bg-secondary/70 px-2.5 py-1 rounded-lg border border-border/40">
            <MapPin className="w-3 h-3 shrink-0" />{job.location}
          </span>
          <span className="flex items-center gap-1 text-xs text-muted-foreground bg-secondary/70 px-2.5 py-1 rounded-lg border border-border/40">
            <Clock className="w-3 h-3 shrink-0" />{job.job_type}
          </span>
        </div>

        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1">
            <DollarSign className="w-4 h-4 text-emerald-500 shrink-0" />
            <span className="text-sm font-bold text-emerald-600">{salary}</span>
            <span className="text-xs text-muted-foreground">/{job.salary_type ? job.salary_type.slice(0, 2) : "mo"}</span>
          </div>
          {job.trust_score > 0 && (
            <span className="flex items-center gap-0.5 text-xs text-amber-600">
              <Star className="w-3 h-3 fill-amber-500 text-amber-500" />
              {job.trust_score}/10
            </span>
          )}
        </div>

        {job.tags && job.tags.length > 1 && (
          <div className="flex flex-wrap gap-1">
            {job.tags.slice(1, 4).map(tag => (
              <span key={tag} className={"text-[10px] font-semibold px-2 py-0.5 rounded-full border " + (tagColors[tag] || "bg-secondary text-muted-foreground border-border/40")}>
                {tag}
              </span>
            ))}
          </div>
        )}

        <Link to={"/job/" + job.id}>
          <Button className="w-full gradient-primary text-white rounded-xl h-9 text-sm font-semibold font-jakarta shadow-sm shadow-violet-500/20 hover:opacity-90 transition-all mt-1 flex items-center justify-center gap-2">
            View and Apply
            <ArrowRight className="w-3.5 h-3.5" />
          </Button>
        </Link>
      </div>
    </motion.div>
  );
}