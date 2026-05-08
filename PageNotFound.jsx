const db = globalThis.__B44_DB__ || { auth:{ isAuthenticated: async()=>false, me: async()=>null }, entities:new Proxy({}, { get:()=>({ filter:async()=>[], get:async()=>null, create:async()=>({}), update:async()=>({}), delete:async()=>({}) }) }), integrations:{ Core:{ UploadFile:async()=>({ file_url:'' }) } } };

import { useEffect, useState } from "react";

import { ShieldAlert, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";

/**
 * RoleGuard — wraps content that should only be visible to specific roles.
 * Usage: <RoleGuard roles={["admin"]}> ... </RoleGuard>
 *        <RoleGuard roles={["employer", "admin"]}> ... </RoleGuard>
 */
export default function RoleGuard({ roles = [], children, fallback }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    db.auth.me().then(me => { setUser(me); setLoading(false); }).catch(() => setLoading(false));
  }, []);

  if (loading) return (
    <div className="flex items-center justify-center h-40">
      <Loader2 className="w-6 h-6 animate-spin text-primary" />
    </div>
  );

  if (!user || !roles.includes(user.role)) {
    if (fallback) return fallback;
    return (
      <div className="flex flex-col items-center justify-center py-20 gap-4 text-center">
        <div className="w-16 h-16 rounded-2xl bg-red-500/10 flex items-center justify-center">
          <ShieldAlert className="w-8 h-8 text-red-500" />
        </div>
        <div>
          <h2 className="font-jakarta font-bold text-xl">Access Restricted</h2>
          <p className="text-muted-foreground text-sm mt-1">
            You need {roles.join(" or ")} access to view this page.
          </p>
        </div>
        <Link to="/">
          <Button className="gradient-primary text-white rounded-xl">Go Home</Button>
        </Link>
      </div>
    );
  }

  return children;
}