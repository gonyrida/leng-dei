import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { getPublicNavigation, type Locale } from "@/lib/db/content";

export async function SiteFooter({ locale }: { locale: Locale }) {
  const navigation = await getPublicNavigation(locale);
  return (
    <footer className="site-footer">
      <div className="footer-top"><div><Link href={`/?lang=${locale}`} className="footer-brand">Leng Dei <span>លេងដី</span></Link><p>Rooted in soil. Growing together.</p></div><div className="footer-links">{navigation.map((item) => <Link key={item.id} href={`${item.href}?lang=${locale}`}>{item.label}</Link>)}</div><a href="mailto:lengdeigarden@gmail.com" className="footer-email">lengdeigarden@gmail.com <ArrowUpRight size={16} /></a></div>
      <div className="footer-bottom"><span>© {new Date().getFullYear()} Leng Dei · Phnom Penh, Cambodia</span><span>A social enterprise growing with nature.</span></div>
    </footer>
  );
}