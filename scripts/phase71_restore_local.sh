#!/bin/sh
# Logical DB round-trip between the two dedicated Phase 7.1 fixtures.
set -eu
umask 077

source_db=supabase_db_tomatocare-closeout-source
restore_db=supabase_db_tomatocare-closeout-restore
backup_dir=$1
test -d "$backup_dir"
test ! -e "$backup_dir/database.sql"

# Refuse a destination holding any user data or bucket objects.
empty=$(docker exec "$restore_db" psql -U supabase_admin -d postgres -qAt -v ON_ERROR_STOP=1 -c \
  "select not exists (select 1 from auth.users)
     and not exists (select 1 from public.profiles)
     and not exists (select 1 from public.predictions)
     and not exists (select 1 from public.feedbacks)
     and not exists (select 1 from storage.objects)")
test "$empty" = t || { echo 'Destination is not an empty closeout database.' >&2; exit 1; }

# Match bucket schema through migrations, then restore object bytes separately through the Storage API.
docker exec "$source_db" pg_dump -U supabase_admin -d postgres --data-only --disable-triggers \
  -t auth.users -t auth.identities \
  -t public.profiles -t public.ai_models -t public.diseases -t public.predictions -t public.feedbacks \
  -t tomatocare_private.prediction_receipts > "$backup_dir/database.sql"

test -s "$backup_dir/database.sql"
{
    printf '%s\n' 'truncate table public.feedbacks, public.predictions, public.profiles, public.diseases, public.ai_models, tomatocare_private.prediction_receipts;'
    cat "$backup_dir/database.sql"
} | docker exec -i "$restore_db" psql -U supabase_admin -d postgres --single-transaction -v ON_ERROR_STOP=1 \
  > "$backup_dir/database-restore.log" 2>&1
