alter table public.predictions
  add column title text check (char_length(title) <= 120),
  add column personal_note text check (char_length(personal_note) <= 1000);

grant update (title, personal_note) on public.predictions to tomatocare_runtime;
