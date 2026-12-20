import { requireAdminPage } from "@/lib/admin-auth";
import { getInbox } from "@/lib/conversations/inbox";
import { ConversationInbox } from "./inbox";
import { visibleInInbox } from "./model";

export default async function ConversationsPage({ searchParams }: { searchParams: Promise<{ id?: string }> }) {
  await requireAdminPage();
  const { id } = await searchParams;
  const inbox = await getInbox();
  const leads = inbox.leads.filter(visibleInInbox);
  return <ConversationInbox key={id} inbox={{ ...inbox, leads }} initialId={Number(id) || undefined} />;
}
