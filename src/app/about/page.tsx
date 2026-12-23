import { Suspense } from "react";
import { ContentPage } from "@/components/public/content-page";

export const metadata = { title: "About Leng Dei", description: "The story and mission of Leng Dei in Phnom Penh." };

export default function AboutPage(props: PageProps<"/about">) {
  return <Suspense fallback={<div className="page-loading" />}><ContentPage slug="about" searchParams={props.searchParams} /></Suspense>;
}