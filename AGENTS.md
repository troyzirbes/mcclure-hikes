<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Hiking journal architecture
- Keep the public journal shell at `/`; protected data and billable place lookups use `requireSupabaseAuth` server functions so the public SSR render never needs a session.
- Store hike records in Lovable Cloud with owner-scoped RLS; derive ownership on the server, never from client input.
- Use Google Maps JavaScript for rendering and the connector gateway's Places API (New) for explicit bounded name searches and save-time location details; no browser Places calls.
- Keep journal filters and view selection in URL search parameters so navigation preserves the chosen view.
- Keep the journal palette and typography in `src/styles.css`; use the same mountain mark for the brand and favicon.

- Clear cached Google coordinates daily before the 30-day retention limit; hide expired pins until save-time refresh to respect provider storage terms.
- Store hike photos in the private `hike-photos` bucket with owner/hike folders and metadata in `hike_photos`; use short-lived signed URLs for display so attendee photos never become public.
- Keep household attendees, friends and pets as separate hike fields; household quick-picks come from the client-safe hiking model.
- Reuse still-valid place coordinates when editing the same park; re-query Google only when the park changes or cached coordinates expire to avoid unnecessary billable lookups.
