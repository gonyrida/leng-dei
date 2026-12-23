import { ActivityEditor } from "@/components/admin/activity-editor";

export const metadata = { title: "Edit activity · Leng Dei CMS" };

export default async function EditActivity(props: PageProps<"/admin/activities/[id]">) {
  const { id } = await props.params;
  return <ActivityEditor activityId={id} />;
}