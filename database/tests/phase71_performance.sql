\set ON_ERROR_STOP on
begin;
set local statement_timeout = '10s';

-- Copy constraints and indexes but no application rows, foreign keys, or Storage objects.
create temporary table bench_profiles (like public.profiles including all) on commit drop;
create temporary table bench_predictions (like public.predictions including all) on commit drop;
create temporary table bench_feedbacks (like public.feedbacks including all) on commit drop;
create temporary table bench_plan (volume integer, query text, run integer, plan jsonb) on commit drop;
insert into bench_profiles (id, full_name)
select md5('owner-' || i)::uuid, 'Vườn mô phỏng ' || i from generate_series(0, 49) i;

do $$
declare
    prior integer := 0;
    volume integer;
    run integer;
    entry record;
    plan jsonb;
begin
    foreach volume in array array[100, 1000, 10000] loop
        insert into bench_predictions
            (id, user_id, image_path, model_id, disease_id, predicted_class, confidence, detections, inference_time_ms, mode, status, created_at)
        select id, owner, owner || '/' || id || '/original.jpg', md5('model')::uuid,
               case when i % 7 = 0 then null else md5('disease-' || i % 2)::uuid end,
               case when i % 7 = 0 then null when i % 2 = 0 then 'healthy' else 'late_blight' end,
               case when i % 7 = 0 then null else 0.85 end,
               case when i % 7 = 0 or i % 3 = 0 then '[]'::jsonb
                    when i % 2 = 0 then '[{"ClassName":"healthy","Box":[0,0,0.5,0.5]}]'::jsonb
                    else '[{"ClassName":"late_blight","Box":[0,0,1,1]},{"ClassName":"leaf_mold","Box":[0.1,0.2,0.6,0.7]}]'::jsonb end,
               case when i % 3 = 0 then 0 else 300 end,
               case when i % 3 = 0 then 'mock' else 'model' end, 'completed',
               now() - make_interval(days => i % 90, mins => i)
        from generate_series(prior + 1, volume) i
        cross join lateral (select md5('image-' || i)::uuid as id, md5('owner-' || i % 50)::uuid as owner) keys;

        insert into bench_feedbacks (prediction_id, user_id, is_correct, suggested_class, comment, created_at)
        select id, user_id, predicted_class = 'healthy', 'leaf_mold', 'Phản hồi mô phỏng', created_at
        from bench_predictions where predicted_class is not null and created_at::date <= current_date
        on conflict (prediction_id) do nothing;

        analyze bench_profiles;
        analyze bench_predictions;
        analyze bench_feedbacks;

        for entry in select * from (values
            ('dashboard_day', $q$select date_trunc('day', created_at), count(*) from bench_predictions
               where status='completed' and mode='model' and created_at >= now() - interval '30d' group by 1 order by 1$q$),
            ('dashboard_boxes', $q$select region->>'ClassName', count(distinct image.id), count(*)
               from bench_predictions image cross join lateral jsonb_array_elements(image.detections) region
               where image.status='completed' and image.mode='model' and image.created_at >= now()-interval '30d' group by 1$q$),
            ('history_page', $q$select id, created_at from bench_predictions where user_id=md5('owner-21')::uuid
               and status<>'pending' order by created_at desc,id limit 20 offset 20$q$),
            ('history_jsonb', $q$select count(*) from bench_predictions where user_id=md5('owner-21')::uuid and status<>'pending'
               and (disease_id=md5('disease-0')::uuid or detections @> '[{"ClassName":"leaf_mold"}]')$q$),
            ('feedback_page', $q$select f.id from bench_feedbacks f join bench_predictions p on p.id=f.prediction_id
               where not f.is_correct and p.mode='model' and f.created_at >= now()-interval '30d'
               order by f.created_at desc,f.id limit 20 offset 20$q$),
            ('user_search', $q$select id from bench_profiles where lower(full_name) like '%vườn mô phỏng 2%'
               order by created_at desc,id limit 20$q$)
        ) as cases(name, sql) loop
            for run in 0..5 loop
                execute 'explain (analyze, buffers, format json) ' || entry.sql into plan;
                insert into bench_plan values (volume, entry.name, run, plan);
            end loop;
        end loop;
        prior := volume;
    end loop;
end $$;

select jsonb_pretty(jsonb_agg(to_jsonb(measurement) order by volume, query)) from (
    select volume, query, count(*) as repetitions,
        round(percentile_cont(0.5) within group (order by (plan->0->>'Execution Time')::numeric)::numeric, 3) as median_ms,
        max((plan->0->>'Execution Time')::numeric) as maximum_ms,
        (array_agg(plan order by run))[1] as first_measured_plan
    from bench_plan where run > 0 group by volume, query
) measurement;
rollback;
