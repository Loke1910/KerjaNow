import { Check, Clock, Eye, CalendarCheck, XCircle, UserCheck, RotateCcw } from "lucide-react";

const steps = [
  { key: "pending", label: "Applied", icon: Clock },
  { key: "reviewed", label: "Reviewed", icon: Eye },
  { key: "shortlisted", label: "Shortlisted", icon: UserCheck },
  { key: "interview", label: "Interview", icon: CalendarCheck },
  { key: "accepted", label: "Accepted", icon: Check },
];

const statusOrder = { pending: 0, reviewed: 1, shortlisted: 2, interview: 3, accepted: 4, rejected: -1, withdrawn: -1 };

export default function ApplicationTimeline({ status, interviewDate, interviewLocation }) {
  if (status === "withdrawn") {
    return (
      <div className="flex items-center gap-2 text-xs text-muted-foreground bg-secondary/60 rounded-xl px-3 py-2">
        <RotateCcw className="w-3.5 h-3.5" /> Application withdrawn
      </div>
    );
  }

  if (status === "rejected") {
    return (
      <div className="flex items-center gap-2 text-xs text-red-600 bg-red-500/10 border border-red-200 rounded-xl px-3 py-2">
        <XCircle className="w-3.5 h-3.5" /> Unfortunately not shortlisted this time
      </div>
    );
  }

  const currentIdx = statusOrder[status] ?? 0;

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-0">
        {steps.map((step, i) => {
          const done = i < currentIdx;
          const active = i === currentIdx;
          const Icon = step.icon;
          return (
            <div key={step.key} className="flex items-center flex-1 last:flex-none">
              <div className="flex flex-col items-center gap-1">
                <div className={`w-7 h-7 rounded-full flex items-center justify-center border-2 transition-all ${
                  done ? "gradient-primary border-transparent text-white" :
                  active ? "border-primary bg-primary/10 text-primary" :
                  "border-border bg-muted text-muted-foreground"
                }`}>
                  {done ? <Check className="w-3.5 h-3.5" /> : <Icon className="w-3 h-3" />}
                </div>
                <span className={`text-[9px] font-semibold text-center leading-tight ${active ? "text-primary" : done ? "text-foreground" : "text-muted-foreground"}`}>
                  {step.label}
                </span>
              </div>
              {i < steps.length - 1 && (
                <div className={`h-0.5 flex-1 mb-4 mx-1 rounded-full transition-all ${done ? "bg-primary" : "bg-border"}`} />
              )}
            </div>
          );
        })}
      </div>

      {status === "interview" && interviewDate && (
        <div className="flex items-center gap-2 text-xs bg-blue-500/10 text-blue-700 dark:text-blue-400 border border-blue-200 dark:border-blue-900 rounded-xl px-3 py-2 mt-1">
          <CalendarCheck className="w-3.5 h-3.5 shrink-0" />
          <span><strong>Interview:</strong> {interviewDate}{interviewLocation ? " · " + interviewLocation : ""}</span>
        </div>
      )}
    </div>
  );
}