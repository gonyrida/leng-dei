import Image from "next/image";
import Link from "next/link";
import { ArrowDown, ArrowUpRight, MoveUpRight } from "lucide-react";
import type { Locale } from "@/lib/db/content";

type Section = { id: string; type: string; data: Record<string, unknown>; content: Record<string, string>; missingTranslation: boolean };
type Program = { id: string; slug: string; title: string; summary: string; description: string; imageUrl?: string | null };
type Statistic = { id: string; value: string; label: string };
type TeamMember = { id: string; name: string; position: string; description: string; imageUrl: string };
type GalleryAlbum = { id: string; slug: string; title: string; description: string; images: { id: string; filename: string; url: string }[] };

function text(data: Record<string, unknown>, key: string, fallback = "") {
  const value = data[key];
  return typeof value === "string" ? value : fallback;
}

function Photo({ src, alt, className = "" }: { src: string; alt: string; className?: string }) {
  return <Image src={src} alt={alt} fill sizes="(max-width: 760px) 100vw, 55vw" className={className} priority={className.includes("hero-image")} />;
}

export function PageSections({ sections, locale, programs = [], statistics = [], team = [], galleries = [] }: { sections: Section[]; locale: Locale; programs?: Program[]; statistics?: Statistic[]; team?: TeamMember[]; galleries?: GalleryAlbum[] }) {
  const showTranslationNote = locale !== "en" && sections.some((section) => section.missingTranslation);
  return <main lang={locale}>{showTranslationNote && <p className="translation-note">Some content is not yet available in this language and is shown in English.</p>}{sections.map((section) => <SectionView key={section.id} section={section} programs={programs} statistics={statistics} team={team} galleries={galleries} />)}</main>;
}

function SectionView({ section, programs, statistics, team, galleries }: { section: Section; programs: Program[]; statistics: Statistic[]; team: TeamMember[]; galleries: GalleryAlbum[] }) {
  const { data, content } = section;
  const image = text(data, "image");
  const alt = text(data, "imageAlt", "Garden and nature");
  const tag = text(data, "tag");

  if (section.type === "hero") return (
    <section className="hero-section"><div className="hero-photo"><Photo src={image} alt={alt} className="hero-image" /><div className="hero-shade" /></div><div className="hero-content"><p className="eyebrow hero-eyebrow">{text(data, "eyebrow")}</p><h1>{content.title}</h1><p className="hero-description">{content.body}</p><div className="hero-actions"><Link className="button button-cream" href={text(data, "primaryHref", "/programs")}>{content.primaryLabel} <ArrowUpRight size={17} /></Link><Link className="text-link light-link" href={text(data, "secondaryHref", "/contact")}>{content.secondaryLabel}</Link></div></div><div className="hero-caption"><span>01 / A PLACE TO GROW</span><span>{text(data, "location")}</span></div><a className="scroll-hint" href="#about" aria-label="Scroll to introduction"><ArrowDown size={18} /></a></section>
  );

  if (section.type === "intro") return (
    <section className="intro-section section-wrap" id="about"><div className="intro-photo image-frame"><Photo src={image} alt={alt} /><span className="image-index">01 — 06</span></div><div className="intro-copy"><p className="eyebrow">{tag}</p><h2>{content.title}</h2><p className="body-copy">{content.body}</p><blockquote>{content.quote}</blockquote><Link className="text-link" href="/about">Our story <ArrowUpRight size={16} /></Link></div></section>
  );

  if (section.type === "mushroom") return (
    <section className="mushroom-section"><div className="mushroom-copy"><p className="eyebrow">{tag}</p><h2>{content.title}</h2><p className="body-copy">{content.body}</p><p className="mushroom-chain">{content.note}</p></div><div className="mushroom-photo image-frame"><Photo src={image} alt={alt} /><span className="photo-caption">A small sign of a larger living network</span></div></section>
  );

  if (section.type === "soil") return (
    <section className="soil-section"><div className="soil-photo image-frame"><Photo src={image} alt={alt} /></div><div className="soil-copy"><p className="eyebrow">{tag}</p><h2>{content.title}</h2><p className="body-copy">{content.body}</p><span className="soil-ring" aria-hidden="true">01</span></div></section>
  );

  if (section.type === "programs") return (
    <section className="programs-section section-wrap" id="programs"><div className="section-heading"><div><p className="eyebrow">{tag}</p><h2>{text(data, "heading")}</h2></div><Link className="round-link" href={text(data, "cta", "/programs")} aria-label="Explore all programs"><MoveUpRight size={19} /></Link></div><div className="activity-grid">{programs.map((program, index) => <Link className="activity-card" key={program.id} href={`/programs/${program.slug}`}><div className="activity-card-image">{program.imageUrl ? <Image src={program.imageUrl} alt="" fill sizes="(max-width: 680px) 84vw, (max-width: 900px) 42vw, 28vw" /> : <div className="activity-image-placeholder" aria-hidden="true">LD</div>}<span>Program</span></div><div className="activity-card-copy"><h3>{program.title}</h3><p>{program.summary}</p><span className="text-link">View details <ArrowUpRight size={15} /></span></div></Link>)}</div></section>
  );

  if (section.type === "space") return (
    <section className="space-section"><div className="space-photo image-frame"><Photo src={image} alt={alt} /><span className="photo-caption">1,000m² · Phnom Penh</span></div><div className="space-copy"><p className="eyebrow">{tag}</p><h2>{content.title}</h2><p className="body-copy">{content.body}</p><Link className="text-link" href={text(data, "href", "/our-space")}>{content.linkLabel} <ArrowUpRight size={16} /></Link><div className="space-stamp"><span>50+</span><small>local food species</small></div></div></section>
  );

  if (section.type === "impact") return (
    <section className="impact-section section-wrap" id="impact"><div className="impact-heading"><p className="eyebrow">{tag}</p><h2>{text(data, "heading")}</h2></div><div className="impact-grid">{statistics.map((stat, index) => <div className="impact-item" key={stat.id}><span className="impact-index">0{index + 1}</span><strong>{stat.value}</strong><p>{stat.label}</p></div>)}</div><p className="sdg-note">Quality Education <span>·</span> Responsible Consumption <span>·</span> Climate Action <span>·</span> Life on Land</p></section>
  );

  if (section.type === "vision") {
    const goals = [content.goal1, content.goal2, content.goal3];
    const values = ["1,000", "1,000", "10,000 m²"];
    return <section className="vision-section"><div className="vision-photo"><Photo src={image} alt={alt} /><div className="vision-photo-shade" /></div><div className="vision-content"><p className="eyebrow">{tag}</p><h2>{content.title}</h2><p className="vision-lead">{content.body}</p><div className="vision-goals">{goals.map((goal, index) => <div key={goal}><strong>{values[index]}</strong><p>{goal}</p></div>)}</div></div></section>;
  }

  if (section.type === "media") {
    const links = Array.isArray(data.links) ? data.links as { label: string; href: string }[] : [];
    return <section className="media-section section-wrap" id="featured"><div className="media-intro"><p className="eyebrow">{tag}</p><h2>{content.title}</h2><p>{content.body}</p></div><div className="media-list">{links.map((link, index) => <a href={link.href} key={link.href} target="_blank" rel="noreferrer"><span>0{index + 1}</span>{link.label}<ArrowUpRight size={16} /></a>)}</div></section>;
  }

  if (section.type === "contact") {
    const contactLinks = [
      ["emailLabel", "email", `mailto:${text(data, "email")}`],
      ["telegramLabel", "telegramLabel", text(data, "telegram")],
      ["facebookLabel", "facebook", text(data, "facebook")],
      ["instagramLabel", "instagram", text(data, "instagram")],
      ["mapsLabel", "maps", text(data, "maps")],
    ].filter(([, , href]) => Boolean(href));
    return <section className="contact-detail section-wrap" id="contact"><div className="contact-detail-heading"><p className="eyebrow">{tag}</p><h2>{content.title}</h2><p>{content.body}</p></div><div className="contact-detail-links">{contactLinks.map(([field, key, href]) => <a key={key} href={href} target={key === "email" ? undefined : "_blank"} rel={key === "email" ? undefined : "noreferrer"}><span>{content[field] || field}</span><strong>{key === "telegramLabel" ? text(data, key) : text(data, key)}</strong><ArrowUpRight size={16} /></a>)}</div></section>;
  }
  if (section.type === "text") return <section className="simple-copy section-wrap"><p className="eyebrow">{tag}</p><h2>{content.title}</h2><p>{content.body}</p></section>;
  if (section.type === "statistics") return <section className="vision-goals simple-goals section-wrap"><div><p className="eyebrow">OUR VISION</p><h2>{content.title}</h2><p>{content.body}</p></div>{["goal1", "goal2", "goal3"].map((field) => <div key={field}><strong>{field === "goal3" ? "10,000 m²" : "1,000"}</strong><p>{content[field]}</p></div>)}</section>;

  if (section.type === "team" && team.length > 0) return <section className="team-section section-wrap"><div className="team-heading"><div><p className="eyebrow">{tag}</p><h2>{content.title}</h2><p>{content.body}</p></div></div><div className="team-grid">{team.map((member) => <article className="team-member" key={member.id}>{member.imageUrl ? <div className="team-photo"><Photo src={member.imageUrl} alt={member.name} /></div> : <div className="team-photo team-photo-empty" aria-hidden="true">LD</div>}<h3>{member.name}</h3><p className="team-position">{member.position}</p><p>{member.description}</p></article>)}</div></section>;

  if (section.type === "gallery") {
    const album = galleries.find((item) => item.slug === text(data, "albumSlug"));
    if (!album?.images.length) return null;
    return <section className="public-gallery section-wrap"><div className="team-heading"><div><p className="eyebrow">{tag}</p><h2>{content.title || album.title}</h2><p>{content.body || album.description}</p></div></div><div className="public-gallery-grid">{album.images.map((image) => <figure key={image.id}><Image src={image.url} alt={image.filename} fill sizes="(max-width: 680px) 84vw, 32vw" /></figure>)}</div></section>;
  }
  return null;
}