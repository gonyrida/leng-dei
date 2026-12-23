import { PageEditor } from "@/components/admin/page-editor";

export const metadata = { title: "Edit page · Leng Dei CMS" };

export default async function EditPage(props: PageProps<"/admin/pages/[id]">) {
  const { id } = await props.params;
  return <PageEditor pageId={id} />;
}