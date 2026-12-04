# Database

Phase 4 uses the Supabase CLI SQL migration history in `supabase/migrations/` as the schema source. The first migration creates tables, policies, the profile trigger and the private bucket. The second seeds the reviewed disease catalog and mock model identity.

Run `tests/phase4_rls.sql` on a disposable instance with the migration owner and permission to switch to `tomatocare_runtime`, `anon` and `authenticated`. The test transaction rolls back. See [database model](../docs/DATABASE.md) and [setup](../docs/SUPABASE_SETUP.md).

