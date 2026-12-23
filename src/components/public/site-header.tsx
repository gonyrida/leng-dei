import Link from "next/link";
import Image from "next/image";
import { ArrowUpRight, Menu } from "lucide-react";
import { getPublicNavigation, type Locale } from "@/lib/db/content";

export async function SiteHeader({ locale, background }: { locale: Locale; background?: string }) {
  const navigation = await getPublicNavigation(locale);
  return (
    <header className="site-header" style={background ? { backgroundColor: background } : undefined}>
      <Link href={`/?lang=${locale}`} className="brand-lockup" aria-label="Leng Dei home">
        <Image src="/logo.png" alt="Leng Dei" width={40} height={40} className="brand-mark" /><span className="brand-name">Leng Dei <small>លេងដី</small></span>
      </Link>
      <nav className="desktop-nav" aria-label="Main navigation">{navigation.map((item) => <Link key={item.id} href={`${item.href}?lang=${locale}`}>{item.label}</Link>)}</nav>
      <Link href={`/contact?lang=${locale}`} className="header-cta">Come visit <ArrowUpRight size={15} /></Link>
      <details className="mobile-menu"><summary aria-label="Open navigation"><Menu size={23} /></summary><nav aria-label="Mobile navigation">{navigation.map((item) => <Link key={item.id} href={`${item.href}?lang=${locale}`}>{item.label}</Link>)}<Link href={`/contact?lang=${locale}`}>Come visit <ArrowUpRight size={15} /></Link></nav></details>
    </header>
  );
}