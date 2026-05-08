const db = globalThis.__B44_DB__ || { auth:{ isAuthenticated: async()=>false, me: async()=>null }, entities:new Proxy({}, { get:()=>({ filter:async()=>[], get:async()=>null, create:async()=>({}), update:async()=>({}), delete:async()=>({}) }) }), integrations:{ Core:{ UploadFile:async()=>({ file_url:'' }) } } };

import { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";

import { motion } from "framer-motion";
import { CalendarCheck, Clock, MapPin, Video, Phone, Building2, CheckCircle, Loader2, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import moment from "moment";

const typeIcons = { "In-Person": MapPin, "Video Call": Video, "Phone Call": Phone };
const typeColors = {
  "In-Person": "bg-emerald-500/10 text-emerald-600 border-emerald-200",
  "Video Call": "bg-blue-500/10 text-blue-600 border-blue-200",
  "Phone Call": "bg-amber-500/10 text-amber-600 border-amber-200",
};

export default function BookInterview() {
  const { slotId } = useParams();
  const [slot, setSlot] = useState(null);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [booking, setBooking] = useState(false);
  const [booked, setBooked] = useState(false);
  const [note, setNote] = useState("");

  useEffect(() => {
    const load = async () => {
      const me = await db.auth.me();
      setUser(me);
      const s = await db.entities.InterviewSlot.get(slotId);
      setSlot(s);
      setLoading(false);
    };
    load();
  }, [slotId]);

  const handleBook = async () => {
    setBooking(true);
    await db.entities.InterviewSlot.update(slotId, {
      status: "booked",
      booked_by_email: user.email,
      booked_by_name: user.full_name,
    });

    // Find existing application if any
    const apps = await db.entities.Application.filter({ job_id: slot.job_id, applicant_email: user.email });
    if (apps.length > 0) {
      await db.entities.Application.update(apps[0].id, {
        status: "interview",
        interview_date: `${slot.date} ${slot.start_time}`,
        interview_location: slot.location || slot.meeting_link || slot.interview_type,
        interview_notes: slot.notes || "",
      });
    }

    // Notify employer
    await db.entities.Notification.create({
      user_email: slot.employer_email,
      title: "Interview Slot Booked!",
      message: `${user.full_name} booked your ${slot.interview_type} slot for ${slot.job_title} on ${moment(slot.date).format("DD MMM")} at ${slot.start_time}.`,
      type: "application_update",
    });

    // Notify candidate
    await db.entities.Notification.create({
      user_email: user.email,
      title: "Interview Confirmed! 🎉",
      message: `Your interview for ${slot.job_title} at ${slot.company_name} is confirmed for ${moment(slot.date).format("ddd, DD MMM YYYY")} at ${slot.start_time}.`,
      type: "application_update",
    });

    setBooked(true);
    setBooking(false);
    toast.success("Interview booked successfully!");
  };

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <Loader2 className="w-8 h-8 animate-spin text-primary" />
    </div>
  );

  if (!slot) return <div className="text-center py-16 text-muted-foreground">Slot not found.</div>;

  const Icon = typeIcons[slot.interview_type] || MapPin;
  const isExpired = moment(slot.date).isBefore(moment(), "day");

  if (booked) {
    return (
      <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
        className="max-w-md mx-auto text-center py-16 space-y-5">
        <div className="w-20 h-20 rounded-3xl bg-emerald-500/10 flex items-center justify-center mx-auto">
          <CheckCircle className="w-10 h-10 text-emerald-500" />
        </div>
        <div>
          <h2 className="font-jakarta font-extrabold text-2xl">Interview Confirmed!</h2>
          <p className="text-muted-foreground mt-2 text-sm">
            Your interview for <strong>{slot.job_title}</strong> at <strong>{slot.company_name}</strong> is booked.
          </p>
        </div>
        <div className="p-4 bg-card rounded-2xl border border-border/50 text-left space-y-2">
          <div className="flex items-center gap-2 text-sm">
            <CalendarCheck className="w-4 h-4 text-primary" />
            <span>{moment(slot.date).format("dddd, DD MMMM YYYY")}</span>
          </div>
          <div className="flex items-center gap-2 text-sm">
            <Clock className="w-4 h-4 text-primary" />
            <span>{slot.start_time} – {slot.end_time}</span>
          </div>
          <div className="flex items-center gap-2 text-sm">
            <Icon className="w-4 h-4 text-primary" />
            <span>{slot.location || slot.meeting_link || slot.interview_type}</span>
          </div>
          {slot.notes && <p className="text-xs text-muted-foreground pt-1 border-t border-border/50">📝 {slot.notes}</p>}
        </div>
        <Link to="/applications">
          <Button className="gradient-primary text-white rounded-xl w-full">View My Applications</Button>
        </Link>
      </motion.div>
    );
  }

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="max-w-md mx-auto space-y-6 pb-24">
      <Link to="/jobs" className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground text-sm">
        <ArrowLeft className="w-4 h-4" /> Back
      </Link>

      <div className="p-6 bg-card rounded-3xl border border-border/50 space-y-5">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl gradient-primary flex items-center justify-center text-white font-bold text-lg font-jakarta">
            {slot.company_name?.[0]}
          </div>
          <div>
            <h2 className="font-jakarta font-bold text-lg leading-tight">{slot.job_title}</h2>
            <p className="text-sm text-muted-foreground flex items-center gap-1">
              <Building2 className="w-3.5 h-3.5" /> {slot.company_name}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3">
          <div className="flex items-center gap-3 p-3 rounded-xl bg-secondary/50 border border-border/40">
            <CalendarCheck className="w-5 h-5 text-primary shrink-0" />
            <div>
              <p className="text-xs text-muted-foreground">Date</p>
              <p className="text-sm font-semibold">{moment(slot.date).format("dddd, DD MMMM YYYY")}</p>
            </div>
          </div>
          <div className="flex items-center gap-3 p-3 rounded-xl bg-secondary/50 border border-border/40">
            <Clock className="w-5 h-5 text-primary shrink-0" />
            <div>
              <p className="text-xs text-muted-foreground">Time</p>
              <p className="text-sm font-semibold">{slot.start_time} – {slot.end_time}</p>
            </div>
          </div>
          <div className="flex items-center gap-3 p-3 rounded-xl bg-secondary/50 border border-border/40">
            <Icon className="w-5 h-5 text-primary shrink-0" />
            <div>
              <p className="text-xs text-muted-foreground">Format</p>
              <p className="text-sm font-semibold">{slot.interview_type}</p>
              {(slot.location || slot.meeting_link) && (
                <p className="text-xs text-muted-foreground mt-0.5">{slot.location || slot.meeting_link}</p>
              )}
            </div>
          </div>
        </div>

        {slot.notes && (
          <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-900/10 border border-amber-200 dark:border-amber-800">
            <p className="text-xs font-semibold text-amber-700 dark:text-amber-400 mb-1">Notes from Employer</p>
            <p className="text-sm text-muted-foreground">{slot.notes}</p>
          </div>
        )}

        {slot.status !== "available" || isExpired ? (
          <div className="p-4 rounded-xl bg-red-50 dark:bg-red-900/10 border border-red-200 text-center">
            <p className="text-sm font-semibold text-red-600">
              {isExpired ? "This slot has expired." : "This slot is no longer available."}
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="p-3 rounded-xl bg-secondary/50 border border-border/40 text-sm">
              Booking as <strong>{user?.full_name}</strong> ({user?.email})
            </div>
            <Button
              onClick={handleBook}
              disabled={booking}
              className="w-full gradient-primary text-white rounded-xl h-12 font-semibold font-jakarta shadow-lg shadow-primary/25"
            >
              {booking ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <CalendarCheck className="w-4 h-4 mr-2" />}
              Confirm Booking
            </Button>
          </div>
        )}
      </div>
    </motion.div>
  );
}