"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import type { Locale } from "@/lib/db/content";

const languages: { code: Locale; label: string }[] = [
  { code: "en", label: "EN" },
  { code: "km", label: "ខ្មែរ" },
  { code: "fr", label: "FR" },
];

export function LanguagePicker({ locale }: { locale: Locale }) {
  const pathname = usePathname();
  const search = useSearchParams();
  return (
    <div className="language-picker" aria-label="Choose language">
      {languages.map((language) => {
        const params = new URLSearchParams(search.toString());
        params.set("lang", language.code);
        return <Link key={language.code} href={`${pathname}?${params.toString()}`} aria-current={locale === language.code ? "page" : undefined} lang={language.code}>{language.label}</Link>;
      })}
    </div>
  );
}