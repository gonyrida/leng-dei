import { Suspense } from "react";
import { ContentPage } from "@/components/public/content-page";

export default async function CustomPage(props: PageProps<"/[slug]">) {
  const { slug } = await props.params;
  return <Suspense fallback={<div className="page-loading" />}><ContentPage slug={slug} searchParams={props.searchParams} /></Suspense>;
}