import { StructuredManager } from "@/components/admin/structured-manager";
import { GalleryManager } from "@/components/admin/gallery-manager";
export const metadata = { title: "Gallery · Leng Dei CMS" };
export default function GalleryAdmin() { return <><StructuredManager kind="gallery" /><GalleryManager /></>; }