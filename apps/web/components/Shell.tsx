"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useAuth } from "@/lib/auth";
import { api } from "@/lib/api";
import { formatDepartment, setDepartmentCatalog, subscribeDepartments } from "@/lib/departments";

const NAV: Record<string, { href: string; label: string }[]> = {
  student: [
    { href: "/dashboard", label: "Overview" },
    { href: "/profile", label: "My profile" },
    { href: "/alumni", label: "Alumni directory" },
    { href: "/jobs", label: "Referral Hub" },
    { href: "/mentors", label: "Find a mentor" },
    { href: "/events", label: "Events" },
    { href: "/notifications", label: "Notifications" },
  ],
  alumni: [
    { href: "/dashboard", label: "Overview" },
    { href: "/profile", label: "My profile" },
    { href: "/alumni", label: "Alumni directory" },
    { href: "/jobs", label: "Referral Hub" },
    { href: "/mentorships", label: "Mentorship" },
    { href: "/events", label: "Events" },
    { href: "/notifications", label: "Notifications" },
  ],
  viewer: [
    { href: "/dashboard", label: "Overview" },
    { href: "/reports", label: "Accreditation reports" },
    { href: "/events", label: "Events" },
  ],
  admin: [
    { href: "/dashboard", label: "Overview" },
    { href: "/profile", label: "My profile" },
    { href: "/admin/users", label: "Verify users" },
    { href: "/admin/departments", label: "Departments" },
    { href: "/alumni", label: "Alumni directory" },
    { href: "/jobs", label: "Job posts" },
    { href: "/mentorships", label: "Mentorship" },
    { href: "/events", label: "Events" },
    { href: "/reports", label: "Reports" },
    { href: "/notifications", label: "Notifications" },
  ],
};

function canAccess(role: string, pathname: string) {
  if (role === "admin") return true;
  if (pathname.startsWith("/admin")) return false;
  if (pathname.startsWith("/reports")) return role === "viewer";
  if (pathname.startsWith("/events/new") || /\/events\/[^/]+\/edit/.test(pathname)) return false;
  if (pathname.startsWith("/profile")) return role === "alumni" || role === "student" || role === "admin";
  // Check /mentorships before /mentors — "/mentorships".startsWith("/mentors") is true
  if (pathname === "/mentorships" || pathname.startsWith("/mentorships/")) return role === "alumni";
  if (pathname === "/mentors" || pathname.startsWith("/mentors/")) return role === "student";
  if (pathname.startsWith("/jobs/new")) return role === "alumni";
  return true;
}

export default function Shell({ children }: { children: React.ReactNode }) {
  const { user, loading, logout } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const [unread, setUnread] = useState(0);
  const [, setDeptTick] = useState(0);

  useEffect(() => {
    if (!loading && !user) router.replace("/");
  }, [loading, user, router]);

  useEffect(() => subscribeDepartments(() => setDeptTick((n) => n + 1)), []);

  useEffect(() => {
    if (!user) return;
    if (!canAccess(user.role, pathname)) {
      if ((pathname === "/mentorships" || pathname.startsWith("/mentorships/")) && user.role === "student") {
        router.replace("/mentors");
      } else if (pathname === "/mentors" || pathname.startsWith("/mentors/")) {
        router.replace("/dashboard");
      } else if (pathname.startsWith("/events")) {
        router.replace("/events");
      } else if (pathname.startsWith("/jobs")) {
        router.replace("/jobs");
      } else {
        router.replace("/dashboard");
      }
    }
  }, [user, pathname, router]);

  useEffect(() => {
    if (!user) return;
    api<{ unread: number }>("/api/notifications")
      .then((d) => setUnread(d.unread))
      .catch(() => {});
  }, [user, pathname]);

  useEffect(() => {
    if (!user) return;
    api<{ departments: { id: number; code: string; name: string; label?: string }[] }>("/api/departments")
      .then((d) => setDepartmentCatalog(d.departments))
      .catch(() => {});
  }, [user]);

  if (loading || !user || !canAccess(user.role, pathname)) {
    return (
      <div className="center-screen">
        <div className="muted">Opening the alumni ledger…</div>
      </div>
    );
  }

  const items = NAV[user.role] || NAV.student;

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand-block">
          <div className="crest">USP</div>
          <div>
            <div className="brand-kicker">University of Southern Punjab</div>
            <div className="brand-title">AMS</div>
          </div>
        </div>
        <nav>
          {items.map((item) => (
            <Link key={item.href} href={item.href} className={pathname === item.href || pathname.startsWith(item.href + "/") ? "active" : ""}>
              {item.label}
              {item.href === "/notifications" && unread > 0 ? <span className="nav-count">{unread}</span> : null}
            </Link>
          ))}
        </nav>
        <div className="sidebar-foot">
          <div className="who">
            <strong>{user.fullName}</strong>
            <span className="role-pill">{user.role}</span>
            {user.department ? <span className="muted tiny">{formatDepartment(user.department)}</span> : null}
          </div>
          <button className="btn ghost small" onClick={logout}>
            Sign out
          </button>
        </div>
      </aside>
      <main className="main">{children}</main>
    </div>
  );
}
