import { Suspense } from "react";
import { ContentPage } from "@/components/public/content-page";

export const metadata = { title: "Our Space", description: "A living classroom in the heart of Phnom Penh." };

export default function SpacePage(props: PageProps<"/our-space">) {
  return <Suspense fallback={<div className="page-loading" />}><ContentPage slug="our-space" searchParams={props.searchParams} /></Suspense>;
}