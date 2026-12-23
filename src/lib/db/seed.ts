import { and, asc, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import {
  activityCategories,
  contentTranslations,
  impactStatistics,
  navigationItems,
  pageSections,
  pages,
  permissions,
  programs,
  roles,
  websiteSettings,
} from "@/lib/db/schema";

type Locale = "en" | "km" | "fr";
type Copy = Record<string, Partial<Record<Locale, string>>>;

async function saveTranslations(type: string, id: string, values: Copy) {
  for (const [field, locales] of Object.entries(values)) {
    for (const [locale, value] of Object.entries(locales)) {
      await db.insert(contentTranslations).values({ entityType: type, entityId: id, field, locale: locale as Locale, value })
        .onConflictDoNothing();
    }
  }
}

async function ensureRole(name: "super_admin" | "editor", description: string) {
  await db.insert(roles).values({ name, description }).onConflictDoNothing();
  const [role] = await db.select().from(roles).where(eq(roles.name, name)).limit(1);
  return role;
}

const programsSeed = [
  { slug: "food-garden-school-program", title: "Food Garden School Program", summary: "Set up a food garden at your school and engage students through grades and seasons.", category: "Schools & Education" },
  { slug: "weekend-community-gardening", title: "Weekend Community Gardening", summary: "Subscribe for 3 months and come garden with us every weekend. Get your hands dirty, together.", category: "Community" },
  { slug: "immersive-workshops-visits", title: "Immersive Workshops & Visits", summary: "Composting, seasonal cooking, agroecology, ecological art. Tailored to your group's needs.", category: "Workshops" },
  { slug: "venue-rental", title: "Venue Rental", summary: "Rent our traditional Khmer wooden house and garden to lead your own sessions in a space rooted in care.", category: "Space" },
  { slug: "compost-city-kit", title: "Compost City Kit", summary: "Say no to landfills. Turn kitchen scraps into compost on your balcony. 500+ sold!", category: "Home Composting" },
  { slug: "learning-lab", title: "Learning Lab", summary: "Participatory science, ecological art, regenerative hydrology — for educators and curious minds.", category: "Research & Innovation" },
];

const homeSections: { type: string; data: Record<string, unknown>; copy: Copy }[] = [
  {
    type: "hero", data: { image: "https://images.unsplash.com/photo-1416879595882-3373a0480b5b?auto=format&fit=crop&w=2200&q=88", imageAlt: "Hands tending young plants in a garden", eyebrow: "លេងដី · PLAY WITH THE SOIL", location: "PHNOM PENH, CAMBODIA", primaryHref: "/programs", secondaryHref: "/contact" },
    copy: { title: { en: "Leng Dei", km: "លេងដី" }, body: { en: "A social enterprise connecting people with soil, biodiversity, and environmental care.", }, primaryLabel: { en: "Explore programs" }, secondaryLabel: { en: "Get in touch" } },
  },
  {
    type: "intro", data: { image: "https://images.unsplash.com/photo-1466692476868-aef1dfb1e735?auto=format&fit=crop&w=1500&q=85", imageAlt: "Green rows in an urban garden", tag: "ABOUT LENG DEI" },
    copy: { title: { en: "A living classroom in the heart of the city." }, body: { en: "Through food gardens, hands-on workshops, and a growing community of learners, we believe nature is the best teacher. Our 1,000m² educational food garden in Phnom Penh is open to everyone." }, quote: { en: "The soil is the foundation of life. Everything that grows, grows from it." } },
  },
  {
    type: "mushroom", data: { image: "https://images.unsplash.com/photo-1504545102780-26774c1bb073?auto=format&fit=crop&w=1500&q=85", imageAlt: "Mushrooms growing on a forest floor", tag: "A SMALL SYMBOL, A BIG IDEA" },
    copy: { title: { en: "Why a mushroom?" }, body: { en: "Mushrooms are the 1% visible part of fungi. The other 99% — the mycelium — forms invisible underground networks connecting all living things. A reminder that care, connection, and community grow beneath the surface." }, note: { en: "Plants & biodiversity · Fungi & mycelium · Soil organisms · Nutrients & roots · Earth" } },
  },
  {
    type: "soil", data: { image: "https://images.unsplash.com/photo-1501004318641-b39e6451bec6?auto=format&fit=crop&w=1600&q=85", imageAlt: "Young plant and living soil", tag: "SOIL BIODIVERSITY" },
    copy: { title: { en: "What lives beneath our feet" }, body: { en: "Every thriving garden begins with a living soil: a community of roots, fungi, and tiny organisms working together. Explore the hidden connections that make the ground beneath us extraordinary." } },
  },
  { type: "programs", data: { tag: "PROGRAMS & OFFERINGS", heading: "Learn by getting your hands in the soil.", cta: "/programs" }, copy: {} },
  {
    type: "space", data: { image: "https://images.unsplash.com/photo-1466692476868-aef1dfb1e735?auto=format&fit=crop&w=1600&q=85", imageAlt: "A green food garden in the city", tag: "THE SPACE", href: "/our-space" },
    copy: { title: { en: "A garden with room to grow." }, body: { en: "A traditional Khmer wooden house, a veggie garden with 50+ local food species, and a growing community — in the heart of Phnom Penh." }, linkLabel: { en: "Discover our space" } },
  },
  { type: "impact", data: { tag: "ROOTED IN REAL NUMBERS", heading: "Every stat is a relationship, a workshop, a hand in the soil." }, copy: {} },
  {
    type: "vision", data: { tag: "VISION · 2040", image: "https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=1800&q=85", imageAlt: "A green landscape at the edge of a garden" },
    copy: { title: { en: "Growing a movement." }, body: { en: "A long-term vision for Cambodia and beyond." }, goal1: { en: "Urban food gardens grown and nurtured as earth-connected classrooms across Cambodia." }, goal2: { en: "Educators in an inclusive, collaborative network for lively and fun ecology education." }, goal3: { en: "Of urban space turned into educational food gardens by 2030." } },
  },
  {
    type: "media", data: { tag: "AS SEEN IN · MEDIA", links: [
      { label: "The Listening Project", href: "https://www.listeningproject.art/" },
      { label: "Mekong Cultural Hub", href: "https://www.mekongculturalhub.org/news/2025/01/local-gatherings-2025/" },
      { label: "YouTube Interview", href: "https://www.youtube.com/watch?v=csxn5x93XBo" },
      { label: "Heinrich Böll Stiftung", href: "https://kh.boell.org/en/2025/05/28/dirt-earth-composting-away-our-waste" },
      { label: "Impact Hub Phnom Penh", href: "https://phnompenh.impacthub.net/impact_library/compost-city/" },
      { label: "Build4People Green Pioneers", href: "https://build4people.org/publication-of-the-7th-video-clip-in-the-context-of-the-build4people-online-exhibition-cambodias-green-pioneers/" },
    ] },
    copy: { title: { en: "Recognized & featured" }, body: { en: "From global summits to local gatherings — Leng Dei's story is being told." } },
  },
  { type: "contact", data: { tag: "COME FIND US", href: "/contact" }, copy: { title: { en: "Let's grow something together." }, body: { en: "Bring your class, your questions, or simply your curiosity." }, linkLabel: { en: "Visit Leng Dei" } } },
];

async function main() {
  const adminRole = await ensureRole("super_admin", "Full access to the Leng Dei CMS.");
  const editorRole = await ensureRole("editor", "Manage public content without critical system settings.");
  for (const role of [adminRole, editorRole]) {
    for (const resource of ["pages", "activities", "programs", "team", "gallery", "media", "inquiries"]) {
      for (const action of ["create", "read", "update", "delete", "publish"]) {
        await db.insert(permissions).values({ roleId: role.id, resource, action }).onConflictDoNothing();
      }
    }
  }

  for (const program of programsSeed) {
    await db.insert(programs).values({ slug: program.slug }).onConflictDoNothing();
    const [row] = await db.select().from(programs).where(eq(programs.slug, program.slug)).limit(1);
    await saveTranslations("program", row.id, {
      title: { en: program.title }, summary: { en: program.summary }, description: { en: program.summary }, category: { en: program.category },
    });
  }

  const categorySeed = ["community", "workshops", "schools", "research", "garden-visits"];
  for (const slug of categorySeed) await db.insert(activityCategories).values({ slug }).onConflictDoNothing();

  const pagesSeed = [
    { slug: "home", title: "Leng Dei | Play with the Soil", description: "A social enterprise in Phnom Penh connecting people with soil, biodiversity, and environmental care." },
    { slug: "about", title: "About Leng Dei", description: "The story and mission of Leng Dei, a social enterprise in Phnom Penh." },
    { slug: "our-space", title: "Our Space | Leng Dei", description: "A living classroom in the heart of Phnom Penh." },
    { slug: "contact", title: "Contact Leng Dei", description: "Get in touch with the Leng Dei garden in Phnom Penh." },
  ];
  for (const pageData of pagesSeed) {
    await db.insert(pages).values({ slug: pageData.slug, status: "published", seoTitle: pageData.title, seoDescription: pageData.description }).onConflictDoNothing();
    const [page] = await db.select().from(pages).where(eq(pages.slug, pageData.slug)).limit(1);
    if (pageData.slug === "home") {
      const existing = await db.select().from(pageSections).where(eq(pageSections.pageId, page.id)).orderBy(asc(pageSections.sortOrder));
      if (existing.length === 0) {
        for (const [index, section] of homeSections.entries()) {
          const [inserted] = await db.insert(pageSections).values({ pageId: page.id, type: section.type, data: section.data, sortOrder: index }).returning();
          await saveTranslations("section", inserted.id, section.copy);
        }
      }
    }
  }

  const about = await db.select().from(pages).where(eq(pages.slug, "about")).limit(1);
  const aboutSections = await db.select().from(pageSections).where(eq(pageSections.pageId, about[0].id));
  if (!aboutSections.length) {
    const sections: { type: string; data: Record<string, unknown>; copy: Copy }[] = [
      { type: "hero", data: { image: "https://images.unsplash.com/photo-1416879595882-3373a0480b5b?auto=format&fit=crop&w=1800&q=85", imageAlt: "Hands tending a food garden", eyebrow: "ABOUT US" }, copy: { title: { en: "Play with the soil." }, body: { en: "Leng Dei means ‘Play with the Soil’ in Khmer. We are a social enterprise in Phnom Penh connecting people with soil, biodiversity, and environmental care." } } },
      { type: "text", data: { tag: "OUR STORY" }, copy: { title: { en: "Nature is the best teacher." }, body: { en: "Through food gardens, hands-on workshops, and a growing community of learners, we bring people closer to the living world around them." } } },
      { type: "statistics", data: { goals: [{ number: "1,000", suffix: " gardens", field: "goal1" }, { number: "1,000", suffix: " educators", field: "goal2" }, { number: "10,000 m²", suffix: " by 2030", field: "goal3" }] }, copy: { title: { en: "Our vision" }, body: { en: "A long-term vision for Cambodia and beyond." }, goal1: { en: "Urban food gardens nurtured as earth-connected classrooms across Cambodia." }, goal2: { en: "Educators in a collaborative network for ecology education." }, goal3: { en: "Urban space turned into educational food gardens." } } },
    ];
    for (const [index, section] of sections.entries()) {
      const [inserted] = await db.insert(pageSections).values({ pageId: about[0].id, type: section.type, data: section.data, sortOrder: index }).returning();
      await saveTranslations("section", inserted.id, section.copy);
    }
  }
  const updatedAboutSections = await db.select().from(pageSections).where(eq(pageSections.pageId, about[0].id));
  if (!updatedAboutSections.some((section) => section.type === "team")) {
    const sortOrder = Math.max(...updatedAboutSections.map((section) => section.sortOrder), 0) + 1;
    const [section] = await db.insert(pageSections).values({ pageId: about[0].id, type: "team", data: { tag: "OUR PEOPLE" }, sortOrder }).returning();
    await saveTranslations("section", section.id, { title: { en: "The people behind the garden" }, body: { en: "Meet the Leng Dei team." } });
  }

  const space = await db.select().from(pages).where(eq(pages.slug, "our-space")).limit(1);
  if (!(await db.select().from(pageSections).where(eq(pageSections.pageId, space[0].id))).length) {
    const [section] = await db.insert(pageSections).values({ pageId: space[0].id, type: "space", data: { image: "https://images.unsplash.com/photo-1466692476868-aef1dfb1e735?auto=format&fit=crop&w=1800&q=85", imageAlt: "Green rows in a Phnom Penh garden", tag: "OUR SPACE" }, sortOrder: 0 }).returning();
    await saveTranslations("section", section.id, { title: { en: "A living classroom in Phnom Penh." }, body: { en: "A traditional Khmer wooden house, a veggie garden with 50+ local food species, and a growing community — in the heart of the city." }, detail: { en: "1,000m² of educational food garden in Phnom Penh." } });
  }
  const spaceSections = await db.select().from(pageSections).where(eq(pageSections.pageId, space[0].id));
  if (!spaceSections.some((section) => section.type === "gallery")) {
    const sortOrder = Math.max(...spaceSections.map((section) => section.sortOrder), 0) + 1;
    const [section] = await db.insert(pageSections).values({ pageId: space[0].id, type: "gallery", data: { tag: "GARDEN GALLERY", albumSlug: "garden-life" }, sortOrder }).returning();
    await saveTranslations("section", section.id, { title: { en: "Life in the garden" }, body: { en: "Photographs from Leng Dei." } });
  }

  const contact = await db.select().from(pages).where(eq(pages.slug, "contact")).limit(1);
  if (!(await db.select().from(pageSections).where(eq(pageSections.pageId, contact[0].id))).length) {
    const [section] = await db.insert(pageSections).values({ pageId: contact[0].id, type: "contact", data: { tag: "CONTACT", email: "lengdeigarden@gmail.com", telegram: "https://t.me/+85577467892", telegramLabel: "Monorom · +855 77 467 892", facebook: "https://www.facebook.com/lengdeigarden/", instagram: "https://www.instagram.com/leng_dei/", maps: "https://maps.app.goo.gl/mL9Ud9uqwoWMm1xF7" }, sortOrder: 0 }).returning();
    await saveTranslations("section", section.id, { title: { en: "Find us in Phnom Penh" }, body: { en: "Questions about a school garden, a workshop, or the space? Send us a note." }, emailLabel: { en: "Email" }, telegramLabel: { en: "Telegram" }, facebookLabel: { en: "Facebook" }, instagramLabel: { en: "Instagram" }, mapsLabel: { en: "Find us on Google Maps" } });
  }

  const [home] = await db.select().from(pages).where(eq(pages.slug, "home")).limit(1);
  const homePageSections = await db.select().from(pageSections).where(eq(pageSections.pageId, home.id));
  if (!homePageSections.some((section) => section.type === "team")) {
    const sortOrder = Math.max(...homePageSections.map((section) => section.sortOrder), 0) + 1;
    const [section] = await db.insert(pageSections).values({ pageId: home.id, type: "team", data: { tag: "OUR PEOPLE" }, sortOrder }).returning();
    await saveTranslations("section", section.id, { title: { en: "Growing together" }, body: { en: "The people caring for the Leng Dei garden." } });
  }
  const latestHomeSections = await db.select().from(pageSections).where(eq(pageSections.pageId, home.id));
  if (!latestHomeSections.some((section) => section.type === "gallery")) {
    const sortOrder = Math.max(...latestHomeSections.map((section) => section.sortOrder), 0) + 1;
    const [section] = await db.insert(pageSections).values({ pageId: home.id, type: "gallery", data: { tag: "GARDEN LIFE", albumSlug: "garden-life" }, sortOrder }).returning();
    await saveTranslations("section", section.id, { title: { en: "A glimpse of the garden" }, body: { en: "Photographs from Leng Dei." } });
  }
  const impactSection = homePageSections.find((section) => section.type === "impact");
  if (impactSection) {
    const stats = [
      { key: "visitors_2025", value: "0", label: "Visitors to Leng Dei in 2025" },
      { key: "workshop_trainees", value: "0", label: "Workshop trainees (all time)" },
      { key: "workshops_2024", value: "0", label: "Workshops & events in 2024" },
      { key: "compost_kits_sold", value: "500+", label: "Compost kits sold" },
      { key: "local_food_species", value: "50+", label: "Local food species in the garden" },
    ];
    for (const [index, stat] of stats.entries()) {
      await db.insert(impactStatistics).values({ key: stat.key, value: stat.value, sortOrder: index }).onConflictDoNothing();
      const [row] = await db.select().from(impactStatistics).where(eq(impactStatistics.key, stat.key)).limit(1);
      await saveTranslations("impact_statistic", row.id, { label: { en: stat.label } });
    }
  }

  const nav = [
    ["About", "/about"], ["Programs", "/programs"], ["Activities", "/activities"], ["Our Space", "/our-space"], ["Contact", "/contact"],
  ] as const;
  for (const [index, [label, href]] of nav.entries()) {
    const [existing] = await db.select().from(navigationItems).where(and(eq(navigationItems.href, href), eq(navigationItems.placement, "header"))).limit(1);
    const [item] = existing
      ? [existing]
      : await db.insert(navigationItems).values({ href, sortOrder: index, placement: "header" }).returning();
    await saveTranslations("navigation", item.id, { label: { en: label } });
  }

  const settingsSeed = [
    ["website_name", "Leng Dei | លេងដី"],
    ["contact_email", "lengdeigarden@gmail.com"],
    ["telegram_url", "https://t.me/+85577467892"],
    ["facebook_url", "https://www.facebook.com/lengdeigarden/"],
    ["instagram_url", "https://www.instagram.com/leng_dei/"],
    ["maps_url", "https://maps.app.goo.gl/mL9Ud9uqwoWMm1xF7"],
    ["default_language", "en"],
    ["available_languages", ["en", "km", "fr"]],
    ["default_seo_title", "Leng Dei | Play with the Soil"],
    ["default_seo_description", "A social enterprise in Phnom Penh connecting people with soil, biodiversity, and environmental care."],
  ] as const;
  for (const [key, value] of settingsSeed) await db.insert(websiteSettings).values({ key, value }).onConflictDoNothing();

  console.info("Seeded verified Leng Dei pages, programs, roles, categories, navigation, and impact fields.");
  console.info("No activities or team members were invented; Khmer and French translations remain marked as missing.");
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});