"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { UserButton, useUser } from "@clerk/nextjs";
import {
  LayoutDashboard,
  Inbox,
  Building2,
  FileText,
  UsersRound,
  Search,
  Settings,
  ShieldCheck,
} from "lucide-react";

const NAV = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard, match: (p: string) => p === "/admin" },
  { href: "/admin/inquiries", label: "Inquiries", icon: Inbox, match: (p: string) => p.startsWith("/admin/inquiries") },
  { href: "/admin/listings", label: "Listings", icon: Building2, match: (p: string) => p.startsWith("/admin/listings") },
  { href: "/admin/blog", label: "Blog", icon: FileText, match: (p: string) => p.startsWith("/admin/blog") },
  { href: "/admin/brokers", label: "Brokers", icon: UsersRound, match: (p: string) => p.startsWith("/admin/brokers") },
  { href: "/admin/seo", label: "SEO", icon: Search, match: (p: string) => p.startsWith("/admin/seo") },
];

export default function Sidebar({ isSuperAdmin = false }: { isSuperAdmin?: boolean }) {
  const pathname = usePathname() || "/";
  const { user } = useUser();
  const displayName =
    user?.fullName || user?.primaryEmailAddress?.emailAddress?.split("@")[0] || "Admin";
  const subline = user?.primaryEmailAddress?.emailAddress || "Admin";

  return (
    <aside className="sidebar w-60 flex-shrink-0 flex flex-col sticky top-0 h-screen overflow-y-auto">
      <div className="px-5 py-6 border-b border-white/10 flex items-center justify-center">
        {/* The "white" logo keeps the brand-blue "AJ", which all but disappears on
            this navy sidebar. brightness-0 + invert renders the whole mark white. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/assets/logo/aj-logo-white.png"
          alt="AJ Commercial Group"
          className="h-12 w-auto brightness-0 invert"
        />
      </div>

      <nav className="flex-1 py-4 px-2">
        {NAV.map((item) => {
          const Icon = item.icon;
          const active = item.match(pathname);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`nav-item ${active ? "active" : ""} flex items-center gap-2.5 px-3 py-2 rounded text-sm`}
            >
              <Icon className="w-4 h-4" />
              {item.label}
            </Link>
          );
        })}

        <div className="text-xs uppercase tracking-wider text-slate-400 px-3 mb-2 mt-6">Account</div>
        <Link
          href="/admin/settings"
          className={`nav-item ${pathname.startsWith("/admin/settings") ? "active" : ""} flex items-center gap-2.5 px-3 py-2 rounded text-sm`}
        >
          <Settings className="w-4 h-4" />
          Settings
        </Link>
        {isSuperAdmin ? (
          <Link
            href="/admin/users"
            className={`nav-item ${pathname.startsWith("/admin/users") ? "active" : ""} flex items-center gap-2.5 px-3 py-2 rounded text-sm`}
          >
            <ShieldCheck className="w-4 h-4" />
            Users
          </Link>
        ) : null}
      </nav>

      <div className="px-3 py-4 border-t border-white/10">
        <div className="flex items-center gap-2.5">
          <UserButton
            appearance={{
              elements: {
                avatarBox: "w-8 h-8",
              },
            }}
            afterSignOutUrl="/sign-in"
          />
          <div className="flex-1 min-w-0">
            <div className="text-white text-xs font-medium truncate">{displayName}</div>
            <div className="text-slate-300 text-xs truncate">{subline}</div>
          </div>
        </div>
      </div>
    </aside>
  );
}
