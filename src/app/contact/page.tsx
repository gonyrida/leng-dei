import { Suspense } from "react";
import { ContentPage } from "@/components/public/content-page";

export const metadata = { title: "Contact Leng Dei", description: "Get in touch with the Leng Dei garden in Phnom Penh." };

export default function ContactPage(props: PageProps<"/contact">) {
  return <Suspense fallback={<div className="page-loading" />}><ContentPage slug="contact" searchParams={props.searchParams} /></Suspense>;
}