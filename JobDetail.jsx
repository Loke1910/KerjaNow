const db = globalThis.__B44_DB__ || { auth:{ isAuthenticated: async()=>false, me: async()=>null }, entities:new Proxy({}, { get:()=>({ filter:async()=>[], get:async()=>null, create:async()=>({}), update:async()=>({}), delete:async()=>({}) }) }), integrations:{ Core:{ UploadFile:async()=>({ file_url:'' }) } } };

import { useState, useEffect } from "react";

import { motion } from "framer-motion";
import { CalendarCheck, Plus, Trash2, Clock, MapPin, Video, Phone, Loader2, Users, Copy, CheckCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import moment from "moment";

const typeIcons = { "In-Person": MapPin, "Video Call": Video, "Phone Call": Phone };
const typeColors = {
  "In-Person": "bg-emerald-500/10 text-emerald-600 border-emerald-200",
  "Video Call": "bg-blue-500/10 text-blue-600 border-blue-200",
  "Phone Call": "bg-amber-500/10 text-amber-600 border-amber-200",
};

export default function InterviewSlots() {
  const [user, setUser] = useState(null);
  const [jobs, setJobs] = useState([]);
  const [slots, setSlots] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [copiedId, setCopiedId] = useState(null);
  const [form, setForm] = useState({
    job_id: "",
    job_title: "",
    date: "",
    start_time: "",
    end_time: "",
    interview_type: "In-Person",
    location: "",
    meeting_link: "",
    notes: "",
  });

  useEffect(() => {
    const load = async () => {
      const me = await db.auth.me();
      setUser(me);
      const myJobs = await db.entities.Job.filter({ employer_email: me.email, status: "active" }, "-created_date");
      setJobs(myJobs);
      const mySlots = await db.entities.InterviewSlot.filter({ employer_email: me.email }, "-date", 100);
      setSlots(mySlots);
      setLoading(false);
    };
    load();
  }, []);

  const handleJobChange = (jobId) => {
    const job = jobs.find(j => j.id === jobId);
    setForm(f => ({ ...f, job_id: jobId, job_title: job?.title || "" }));
  };

  const handleCreate = async () => {
    if (!form.job_id || !form.date || !form.start_time || !form.end_time) {
      toast.error("Please fill in all required fields");
      return;
    }
    const slot = await db.entities.InterviewSlot.create({
      ...form,
      employer_email: user.email,
      company_name: user.company_name || user.full_name,
      status: "available",
    });
    setSlots(prev => [slot, ...prev]);
    setForm({ job_id: "", job_title: "", date: "", start_time: "", end_time: "", interview_type: "In-Person", location: "", meeting_link: "", notes: "" });
    setShowForm(false);
    toast.success("Time slot created! Candidates can now book it.");
  };

  const handleDelete = async (slotId) => {
    await db.entities.InterviewSlot.delete(slotId);
    setSlots(prev => prev.filter(s => s.id !== slotId));
    toast.success("Slot removed");
  };

  const handleCancel = async (slot) => {
    await db.entities.InterviewSlot.update(slot.id, { status: "cancelled" });
    setSlots(prev => prev.map(s => s.id === slot.id ? { ...s, status: "cancelled" } : s));
    if (slot.booked_by_email) {
      await db.entities.Notification.create({
        user_email: slot.booked_by_email,
        title: "Interview Slot Cancelled",
        message: `Your interview slot for ${slot.job_title} on ${moment(slot.date).format("DD MMM")} at ${slot.start_time} has been cancelled by the employer.`,
        type: "application_update",
      });
    }
    toast.success("Slot cancelled");
  };

  const copyBookingLink = (slotId) => {
    const link = `${window.location.origin}/book-interview/${slotId}`;
    navigator.clipboard.writeText(link);
    setCopiedId(slotId);
    setTimeout(() => setCopiedId(null), 2000);
    toast.success("Booking link copied!");
  };

  if (loading) return <div className="flex items-center justify-center h-64"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>;

  const available = slots.filter(s => s.status === "available");
  const booked = slots.filter(s => s.status === "booked");
  const past = slots.filter(s => ["cancelled", "completed"].includes(s.status));

  const SlotCard = ({ slot }) => {
    const Icon = typeIcons[slot.interview_type] || MapPin;
    return (
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
        className="p-4 bg-card rounded-2xl border border-border/50 space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="font-jakarta font-semibold text-sm">{slot.job_title}</p>
            <div className="flex items-center gap-2 mt-1 flex-wrap">
              <span className="flex items-center gap-1 text-xs text-muted-foreground">
                <Clock className="w-3 h-3" />
                {moment(slot.date).format("ddd, DD MMM YYYY")} · {slot.start_time} – {slot.end_time}
              </span>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <Badge className={`text-xs border ${typeColors[slot.interview_type]}`}>
              <Icon className="w-2.5 h-2.5 mr-1" />{slot.interview_type}
            </Badge>
            <Badge variant="outline" className={`text-xs ${slot.status === "booked" ? "border-blue-300 text-blue-600" : slot.status === "available" ? "border-emerald-300 text-emerald-600" : "text-muted-foreground"}`}>
              {slot.status}
            </Badge>
          </div>
        </div>

        {slot.status === "booked" && slot.booked_by_name && (
          <div className="flex items-center gap-2 p-2.5 bg-blue-50 dark:bg-blue-900/20 rounded-xl border border-blue-200 dark:border-blue-800">
            <div className="w-7 h-7 rounded-lg gradient-primary flex items-center justify-center text-white text-xs font-bold shrink-0">
              {slot.booked_by_name[0]}
            </div>
            <div>
              <p className="text-xs font-semibold">{slot.booked_by_name}</p>
              <p className="text-xs text-muted-foreground">{slot.booked_by_email}</p>
            </div>
            <Users className="w-4 h-4 text-blue-500 ml-auto" />
          </div>
        )}

        {(slot.location || slot.meeting_link) && (
          <p className="text-xs text-muted-foreground flex items-center gap-1">
            <MapPin className="w-3 h-3" />
            {slot.location || slot.meeting_link}
          </p>
        )}

        {slot.notes && <p className="text-xs text-muted-foreground italic">"{slot.notes}"</p>}

        <div className="flex gap-2 flex-wrap">
          {slot.status === "available" && (
            <Button size="sm" variant="outline" className="h-7 rounded-lg text-xs gap-1" onClick={() => copyBookingLink(slot.id)}>
              {copiedId === slot.id ? <CheckCircle className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
              {copiedId === slot.id ? "Copied!" : "Copy Link"}
            </Button>
          )}
          {["available", "booked"].includes(slot.status) && (
            <Button size="sm" variant="outline" className="h-7 rounded-lg text-xs text-red-600 border-red-300 hover:bg-red-50" onClick={() => handleCancel(slot)}>
              Cancel
            </Button>
          )}
          {slot.status === "cancelled" && (
            <Button size="sm" variant="outline" className="h-7 rounded-lg text-xs text-muted-foreground" onClick={() => handleDelete(slot.id)}>
              <Trash2 className="w-3 h-3 mr-1" /> Delete
            </Button>
          )}
        </div>
      </motion.div>
    );
  };

  return (
    <div className="space-y-6 pb-24">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-jakarta font-extrabold text-3xl">Interview Slots</h1>
          <p className="text-muted-foreground text-sm mt-1">Create slots — candidates book directly, no back-and-forth needed.</p>
        </div>
        <Button className="gradient-primary text-white rounded-xl gap-2 shadow-lg shadow-primary/25" onClick={() => setShowForm(true)}>
          <Plus className="w-4 h-4" /> Add Slot
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-3">
        {[
          { label: "Available", value: available.length, color: "text-emerald-600" },
          { label: "Booked", value: booked.length, color: "text-blue-600" },
          { label: "Total", value: slots.length, color: "text-foreground" },
        ].map((s, i) => (
          <div key={i} className="p-4 bg-card rounded-2xl border border-border/50 text-center">
            <p className={`font-jakarta font-extrabold text-2xl ${s.color}`}>{s.value}</p>
            <p className="text-xs text-muted-foreground mt-0.5">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Available Slots */}
      {available.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-jakarta font-semibold text-sm text-muted-foreground uppercase tracking-wider">Available ({available.length})</h2>
          {available.map(s => <SlotCard key={s.id} slot={s} />)}
        </section>
      )}

      {/* Booked Slots */}
      {booked.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-jakarta font-semibold text-sm text-muted-foreground uppercase tracking-wider">Booked ({booked.length})</h2>
          {booked.map(s => <SlotCard key={s.id} slot={s} />)}
        </section>
      )}

      {/* Past */}
      {past.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-jakarta font-semibold text-sm text-muted-foreground uppercase tracking-wider">Past / Cancelled</h2>
          {past.map(s => <SlotCard key={s.id} slot={s} />)}
        </section>
      )}

      {slots.length === 0 && (
        <div className="text-center py-16 rounded-2xl border border-dashed border-border">
          <CalendarCheck className="w-12 h-12 text-muted-foreground mx-auto mb-3 opacity-40" />
          <p className="font-jakarta font-semibold text-muted-foreground">No slots yet</p>
          <p className="text-sm text-muted-foreground mt-1">Create time slots and share the booking link with candidates.</p>
        </div>
      )}

      {/* Create Slot Dialog */}
      <Dialog open={showForm} onOpenChange={setShowForm}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>Create Interview Slot</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="text-xs font-medium text-muted-foreground mb-1 block">Job Position *</label>
              <Select value={form.job_id} onValueChange={handleJobChange}>
                <SelectTrigger className="rounded-xl"><SelectValue placeholder="Select job" /></SelectTrigger>
                <SelectContent>
                  {jobs.map(j => <SelectItem key={j.id} value={j.id}>{j.title}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground mb-1 block">Date *</label>
              <Input type="date" value={form.date} onChange={e => setForm(f => ({ ...f, date: e.target.value }))} className="rounded-xl" min={new Date().toISOString().split("T")[0]} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1 block">Start Time *</label>
                <Input type="time" value={form.start_time} onChange={e => setForm(f => ({ ...f, start_time: e.target.value }))} className="rounded-xl" />
              </div>
              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1 block">End Time *</label>
                <Input type="time" value={form.end_time} onChange={e => setForm(f => ({ ...f, end_time: e.target.value }))} className="rounded-xl" />
              </div>
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground mb-1 block">Interview Type</label>
              <Select value={form.interview_type} onValueChange={v => setForm(f => ({ ...f, interview_type: v }))}>
                <SelectTrigger className="rounded-xl"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="In-Person">In-Person</SelectItem>
                  <SelectItem value="Video Call">Video Call</SelectItem>
                  <SelectItem value="Phone Call">Phone Call</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {form.interview_type === "In-Person" && (
              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1 block">Location</label>
                <Input placeholder="e.g. Level 5, Menara KL" value={form.location} onChange={e => setForm(f => ({ ...f, location: e.target.value }))} className="rounded-xl" />
              </div>
            )}
            {form.interview_type === "Video Call" && (
              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1 block">Meeting Link</label>
                <Input placeholder="https://meet.google.com/..." value={form.meeting_link} onChange={e => setForm(f => ({ ...f, meeting_link: e.target.value }))} className="rounded-xl" />
              </div>
            )}
            <div>
              <label className="text-xs font-medium text-muted-foreground mb-1 block">Notes for Candidate</label>
              <Textarea placeholder="What to prepare, dress code, etc." value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} className="rounded-xl" rows={2} />
            </div>
            <Button onClick={handleCreate} className="w-full gradient-primary text-white rounded-xl gap-2">
              <CalendarCheck className="w-4 h-4" /> Create Slot
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}