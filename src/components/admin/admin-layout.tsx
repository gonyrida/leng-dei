import Link from "next/link";
import { Activity, FileText, GalleryVerticalEnd, Image, LayoutDashboard, Link2, Mail, Settings2, Sprout, Users, ChartNoAxesColumnIncreasing } from "lucide-react";
import type { ReactNode } from "react";
import { getCmsUser } from "@/lib/auth/authorization";
import { auth } from "@/lib/auth/server";
import { BootstrapAdmin } from "@/components/admin/bootstrap-admin";

const navigation = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard },
  { href: "/admin/pages", label: "Pages", icon: FileText },
  { href: "/admin/activities", label: "Activities", icon: Activity },
  { href: "/admin/programs", label: "Programs", icon: Sprout },
  { href: "/admin/team", label: "Team", icon: Users },
  { href: "/admin/gallery", label: "Gallery", icon: GalleryVerticalEnd },
  { href: "/admin/media", label: "Media library", icon: Image },
  { href: "/admin/statistics", label: "Impact", icon: ChartNoAxesColumnIncreasing },
  { href: "/admin/navigation", label: "Navigation", icon: Link2 },
  { href: "/admin/inquiries", label: "Inquiries", icon: Mail },
  { href: "/admin/settings", label: "Settings", icon: Settings2 },
];

export async function AdminLayout({ children }: { children: ReactNode }) {
  const user = await getCmsUser();
  if (!user) {
    const { data: session } = await auth.getSession();
    return <main className="admin-access"><div className="admin-access-mark">LD</div><p className="eyebrow">LENG DEI CONTENT STUDIO</p><h1>{session?.user ? "Your account is not set up for the CMS." : "Sign in to continue."}</h1><p>{session?.user ? "Ask a Super Admin to grant access, or use the initial account setup if you are the designated first administrator." : "Your website workspace is waiting."}</p>{session?.user ? <BootstrapAdmin /> : <Link className="button button-forest" href="/auth/sign-in">Sign in</Link>}</main>;
  }

  return <div className="admin-shell"><aside className="admin-sidebar"><Link className="admin-logo" href="/admin"><span>LD</span><strong>Leng Dei<small>CONTENT STUDIO</small></strong></Link><p className="sidebar-label">WORKSPACE</p><nav>{navigation.map(({ href, label, icon: Icon }) => <Link className="admin-nav-link" href={href} key={href}><Icon size={17} strokeWidth={1.7} />{label}</Link>)}</nav><div className="admin-sidebar-bottom"><Link href="/">View website <span>↗</span></Link><form action={async () => { "use server"; await auth.signOut(); }}><button type="submit">Sign out · {user.email}</button></form></div></aside><div className="admin-main"><header className="admin-topbar"><span>Content studio <span>/</span> Phnom Penh</span><div><span className="admin-role">{user.role.replace("_", " ")}</span><span className="admin-avatar">{user.email.slice(0, 1).toUpperCase()}</span></div></header><main className="admin-content">{children}</main></div></div>;
}