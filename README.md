# KinkCheck.Top

A web app for filling out Templates, backed by Astro + Drizzle + SQLite.

## Architecture (high level)

| Layer          | Tech                                  | What it does                                                  |
| -------------- | ------------------------------------- | ------------------------------------------------------------- |
| **Frontend**   | Astro components + vanilla JavaScript | Server-rendered pages with delegated rating controls          |
| **Actions**    | Astro Actions                         | Public "API" at `/_actions/*`, will be used for saving Checks |
| **Middleware** | Astro Middleware                      | Rate limiting & production gating on all Action calls         |
| **User Data**  | Drizzle ORM + SQLite                  | Persistent Check storage                                      |

For implementation details, conventions, and development commands see **[AGENTS.md](AGENTS.md)**.

## Vocabulary

- **Template**: The "form" presented to users (e.g. "KinkCheck Classic"). Stored as Content Collections in YAML files. Each revision lives in a separate `templates/[template_id]/[template_revision].yaml` file.
- **Check**: What a user fills out on the site — currently a nested list of ratings, soon stored in SQLite. Each Check references its Template by `id` and `revision`, allowing it to be presented as it was filled out, or upgraded to a newer revision.

## Getting started

```bash
npm install
npm run dev
```

## Releases and deployment

Pushes to `daddy` deploy to [Bottom.KinkCheck.Top](https://bottom.kinkcheck.top).
To release to [KinkCheck.Top](https://kinkcheck.top), use **Actions > Main > Run workflow**, select `daddy`, and enter the full commit SHA from the footer link on the Bottom build you tested.

CI sets `GIT_REF=bottom` for Bottom builds so they use Bottom branding even though the source commit comes from `daddy`.

| Variable  | Purpose                                                                                           |
| --------- | ------------------------------------------------------------------------------------------------- |
| `GIT_SHA` | Source commit, used for the footer and database backups                                           |
| `GIT_REF` | Build label shown in the footer. Set it to `daddy` to use production behavior, including locally. |

## Contributing

Issue tracker and pull requests are open — improvements, bug fixes, and feature suggestions are welcome.

### Adding a new Template or revision

To add a new Template, register its ID, name, and type in `tMeta` in `src/content.config.ts`, then add `templates/[id]/[revision].yaml`. For a new revision of an existing Template, add a new YAML file. The `created` date determines which revision is current.

Each kink row's third value is a numeric ID. Ratings are stored by these IDs, so don't change it when moving a kink to another category or renaming it. Keep position order stable across revisions; ratings for a kink's positions are stored in that order. Keep an ID for the same concept across revisions. Give distinct kinks different IDs, and do not reuse an old ID for an unrelated kink. IDs must uniquely identify one kink within a Template.

When changing a kink's name between revisions, group the old and new names under
the Template's ID in the `aliases` table in
[`templates.test.ts`](test/templates.test.ts). The test checks that no IDs are
being reused for different kinks. If the old name is already in a group, add the
new name to that group. For example, extend `[A, B]` to `[A, B, C]` when `B`
becomes `C`.

Currently, different Templates may use the same IDs. If a Template is derived from another, it's recommended to reuse IDs for kinks that keep the same meaning.
