// The local Next dev server has no Vercel Cron. Keep listening even when the admin tab is closed.
export async function register() {
  if (
    process.env.NEXT_RUNTIME === "nodejs" &&
    process.env.NODE_ENV === "development" &&
    process.env.LOCAL_INBOX_WATCH === "true"
  ) {
    const { watchReplies } = await import("./lib/conversations/watch");
    watchReplies();
  }
}
