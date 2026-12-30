import { requireAdminPage } from "@/lib/admin-auth";
import { errorText, listMail } from "@/lib/mailbox/server";
import { mailEnabled } from "@/lib/conversations/mail";
import { Mailbox } from "./mailbox";

export default async function MailPage() {
  const user = await requireAdminPage();
  let initial = null;
  let error = "";
  try {
    initial = await listMail("inbox", "", 0, false);
  } catch (e) {
    error = errorText(e);
  }
  return <Mailbox initial={initial} error={error} sender={user.name} enabled={mailEnabled()} />;
}
