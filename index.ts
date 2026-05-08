const db = globalThis.__B44_DB__ || { auth:{ isAuthenticated: async()=>false, me: async()=>null }, entities:new Proxy({}, { get:()=>({ filter:async()=>[], get:async()=>null, create:async()=>({}), update:async()=>({}), delete:async()=>({}) }) }), integrations:{ Core:{ UploadFile:async()=>({ file_url:'' }) } } };

import { useState, useEffect, useRef } from "react";

import { motion, AnimatePresence } from "framer-motion";
import {
  Sparkles, Send, Loader2, User, Bot, RefreshCw,
  Briefcase, TrendingUp, MessageCircle, Lightbulb,
  DollarSign, FileText, Target, Zap, ChevronRight, Star
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";

const QUICK_PROMPTS = [
  { icon: DollarSign, label: "Negotiate my salary", color: "from-emerald-500 to-teal-600", prompt: "Help me negotiate a higher salary. What should I say and what are good strategies for the Malaysian job market?" },
  { icon: Briefcase, label: "Prep for interview", color: "from-blue-500 to-cyan-600", prompt: "Help me prepare for a job interview. What are the most common interview questions in Malaysia and how should I answer them?" },
  { icon: FileText, label: "Improve my resume", color: "from-violet-500 to-purple-600", prompt: "Give me specific tips to make my resume stand out to Malaysian employers. What do local companies look for?" },
  { icon: TrendingUp, label: "Best-paying skills", color: "from-amber-500 to-orange-600", prompt: "What are the highest-paying skills and certifications I can learn right now in Malaysia? Which ones have the best job market demand?" },
  { icon: Target, label: "Career change advice", color: "from-pink-500 to-rose-600", prompt: "I'm thinking of switching careers. How do I identify transferable skills and make a successful transition in Malaysia?" },
  { icon: MessageCircle, label: "Handle rejection", color: "from-slate-500 to-slate-700", prompt: "I keep getting rejected from job applications. What am I likely doing wrong and how can I improve my chances?" },
];

const PERSONAS = [
  { id: "career", label: "Career Strategist", desc: "Long-term career planning", icon: TrendingUp },
  { id: "interview", label: "Interview Coach", desc: "Interview prep & confidence", icon: Briefcase },
  { id: "salary", label: "Salary Advisor", desc: "Negotiation & compensation", icon: DollarSign },
  { id: "resume", label: "Resume Expert", desc: "CV & LinkedIn optimization", icon: FileText },
];

function MessageBubble({ msg }) {
  const isUser = msg.role === "user";
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className={`flex gap-3 ${isUser ? "justify-end" : "justify-start"}`}
    >
      {!isUser && (
        <div className="w-8 h-8 rounded-xl gradient-primary flex items-center justify-center shrink-0 mt-0.5 shadow-sm">
          <Sparkles className="w-4 h-4 text-white" />
        </div>
      )}
      <div className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
        isUser
          ? "gradient-primary text-white rounded-tr-sm"
          : "bg-card border border-border/60 text-foreground rounded-tl-sm"
      }`}>
        <p className="whitespace-pre-wrap">{msg.content}</p>
      </div>
      {isUser && (
        <div className="w-8 h-8 rounded-xl bg-secondary flex items-center justify-center shrink-0 mt-0.5">
          <User className="w-4 h-4 text-muted-foreground" />
        </div>
      )}
    </motion.div>
  );
}

export default function CareerCoach() {
  const [user, setUser] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [persona, setPersona] = useState("career");
  const [hasStarted, setHasStarted] = useState(false);
  const bottomRef = useRef(null);

  useEffect(() => {
    db.auth.me().then(setUser);
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const buildSystemPrompt = (p, u) => {
    const personaPrompts = {
      career: "You are an expert Malaysian career strategist with 15+ years helping professionals advance their careers. You give actionable, Malaysia-specific advice about career growth, industry trends, and professional development.",
      interview: "You are a top-tier interview coach specializing in Malaysian companies. You help candidates prepare compelling answers, practice common questions, and build confidence. You know what Grab, Maybank, Petronas, AirAsia and other Malaysian employers look for.",
      salary: "You are a salary negotiation expert who knows Malaysian salary benchmarks across all industries. You give specific numbers, negotiation scripts, and strategies tailored to the Malaysian job market.",
      resume: "You are a resume and LinkedIn optimization expert who understands what Malaysian HR managers and ATS systems look for. You give specific, actionable improvements with examples.",
    };
    const userContext = u ? `User context: Name: ${u.full_name}, Role preference: ${u.desired_job_type || "not set"}, Location: ${u.location || "Malaysia"}, Skills: ${(u.skills || []).join(", ") || "not specified"}.` : "";
    return `${personaPrompts[p]} ${userContext} Keep responses concise, practical and encouraging. Use Malaysian context (RM for salaries, local companies as examples). Format with clear paragraphs. Do not use markdown headers or bullet symbols — write in clean flowing text.`;
  };

  const sendMessage = async (text) => {
    const content = (text || input).trim();
    if (!content || loading) return;
    setInput("");
    setHasStarted(true);

    const userMsg = { role: "user", content };
    const newMessages = [...messages, userMsg];
    setMessages(newMessages);
    setLoading(true);

    const history = newMessages.map(m => `${m.role === "user" ? "User" : "Coach"}: ${m.content}`).join("\n\n");
    const fullPrompt = `${buildSystemPrompt(persona, user)}\n\nConversation so far:\n${history}\n\nCoach:`;

    const reply = await db.integrations.Core.InvokeLLM({ prompt: fullPrompt });
    setMessages(prev => [...prev, { role: "assistant", content: reply }]);
    setLoading(false);
  };

  const reset = () => { setMessages([]); setHasStarted(false); setInput(""); };

  const currentPersona = PERSONAS.find(p => p.id === persona);

  return (
    <div className="max-w-3xl mx-auto space-y-0 pb-24 flex flex-col" style={{ minHeight: "calc(100vh - 160px)" }}>
      {/* Header */}
      <div className="space-y-4 pb-4">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl gradient-primary flex items-center justify-center glow-primary">
              <Sparkles className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="font-jakarta font-extrabold text-2xl leading-tight">AI Career Coach</h1>
              <p className="text-xs text-muted-foreground">Powered by advanced AI · Malaysia-specific advice</p>
            </div>
          </div>
          {hasStarted && (
            <Button variant="outline" size="sm" onClick={reset} className="rounded-xl gap-2 text-xs">
              <RefreshCw className="w-3.5 h-3.5" /> New Chat
            </Button>
          )}
        </div>

        {/* Persona selector */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {PERSONAS.map(p => (
            <button key={p.id} onClick={() => { setPersona(p.id); if (hasStarted) reset(); }}
              className={`flex flex-col items-start gap-1 p-3 rounded-xl border text-left transition-all ${
                persona === p.id
                  ? "gradient-primary text-white border-transparent shadow-lg shadow-primary/25"
                  : "bg-card border-border/60 hover:border-primary/40 text-foreground"
              }`}>
              <p.icon className={`w-4 h-4 ${persona === p.id ? "text-white" : "text-primary"}`} />
              <p className="font-jakarta font-semibold text-xs">{p.label}</p>
              <p className={`text-[10px] leading-tight ${persona === p.id ? "text-white/80" : "text-muted-foreground"}`}>{p.desc}</p>
            </button>
          ))}
        </div>
      </div>

      {/* Chat area */}
      <div className="flex-1 flex flex-col">
        {!hasStarted ? (
          /* Landing / quick prompts */
          <div className="space-y-6 py-4">
            <div className="text-center space-y-2 py-4">
              <div className="w-16 h-16 rounded-2xl gradient-primary flex items-center justify-center mx-auto glow-primary animate-pulse-glow">
                <Sparkles className="w-8 h-8 text-white" />
              </div>
              <h2 className="font-jakarta font-bold text-xl">
                Hi{user?.full_name ? `, ${user.full_name.split(" ")[0]}` : ""}! I'm your {currentPersona?.label}.
              </h2>
              <p className="text-muted-foreground text-sm max-w-sm mx-auto">
                Ask me anything about your career. I give Malaysia-specific, honest, actionable advice — not generic tips.
              </p>
            </div>

            <div>
              <p className="text-xs font-semibold text-muted-foreground mb-3 uppercase tracking-wide">Quick Questions</p>
              <div className="grid sm:grid-cols-2 gap-2">
                {QUICK_PROMPTS.map((qp, i) => (
                  <motion.button
                    key={i}
                    initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}
                    onClick={() => sendMessage(qp.prompt)}
                    className="flex items-center gap-3 p-3.5 rounded-xl bg-card border border-border/60 text-left hover:border-primary/40 hover:shadow-md hover:shadow-primary/5 transition-all group"
                  >
                    <div className={`w-8 h-8 rounded-lg bg-gradient-to-br ${qp.color} flex items-center justify-center shrink-0`}>
                      <qp.icon className="w-4 h-4 text-white" />
                    </div>
                    <span className="text-sm font-medium group-hover:text-primary transition-colors">{qp.label}</span>
                    <ChevronRight className="w-3.5 h-3.5 text-muted-foreground ml-auto opacity-0 group-hover:opacity-100 transition-opacity" />
                  </motion.button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap gap-2 items-center justify-center text-xs text-muted-foreground py-2">
              {["Trusted by 1,200+ job seekers", "Malaysia-specific advice", "100% private"].map((t, i) => (
                <span key={i} className="flex items-center gap-1"><Star className="w-3 h-3 text-amber-400 fill-amber-400" /> {t}</span>
              ))}
            </div>
          </div>
        ) : (
          /* Chat messages */
          <div className="space-y-4 py-4 min-h-64">
            <AnimatePresence>
              {messages.map((msg, i) => <MessageBubble key={i} msg={msg} />)}
            </AnimatePresence>
            {loading && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex gap-3 items-start">
                <div className="w-8 h-8 rounded-xl gradient-primary flex items-center justify-center shrink-0">
                  <Sparkles className="w-4 h-4 text-white" />
                </div>
                <div className="bg-card border border-border/60 rounded-2xl rounded-tl-sm px-4 py-3 flex items-center gap-2">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-primary" />
                  <span className="text-xs text-muted-foreground">Thinking...</span>
                </div>
              </motion.div>
            )}
            <div ref={bottomRef} />
          </div>
        )}
      </div>

      {/* Input bar */}
      <div className="sticky bottom-20 lg:bottom-4 z-10 pt-3">
        <div className="bg-card/80 backdrop-blur-xl rounded-2xl border border-border/60 shadow-xl p-3 space-y-2">
          {hasStarted && (
            <div className="flex gap-2 overflow-x-auto pb-1">
              {["Elaborate on that", "Give me an example", "What should I say exactly?", "How does this apply to Malaysia?"].map(s => (
                <button key={s} onClick={() => sendMessage(s)}
                  className="shrink-0 text-xs px-3 py-1.5 rounded-xl bg-secondary hover:bg-border transition-colors text-muted-foreground whitespace-nowrap">
                  {s}
                </button>
              ))}
            </div>
          )}
          <div className="flex gap-2 items-end">
            <Textarea
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendMessage(); } }}
              placeholder={`Ask your ${currentPersona?.label}...`}
              className="flex-1 rounded-xl resize-none min-h-[44px] max-h-32 text-sm border-0 bg-secondary/50 focus-visible:ring-1"
              rows={1}
            />
            <Button onClick={() => sendMessage()} disabled={!input.trim() || loading}
              className="gradient-primary text-white rounded-xl h-11 w-11 p-0 shrink-0 shadow-sm">
              <Send className="w-4 h-4" />
            </Button>
          </div>
          <p className="text-[10px] text-muted-foreground text-center">AI advice is a guide, not a guarantee. Always verify with professionals.</p>
        </div>
      </div>
    </div>
  );
}