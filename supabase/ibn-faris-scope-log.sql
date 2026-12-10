-- ============================================================
-- ابن فارس — سجل قرارات النطاق
-- ============================================================
-- يسجّل كل قرار لمصنّف النطاق (in / out / unclear) لأغراض المراقبة وتحسين
-- التعليمات فقط: هل رُفض سؤال مشروع؟ هل مرّ سؤال أجنبي؟
--
-- لا يُقرأ هذا الجدول إلا بمفتاح service_role (دالة الحافة)؛ RLS مفعّل ولا
-- توجد سياسة وصول لـ anon أو authenticated، فلا يستطيع أي مستخدم قراءته.
--
-- شغّل هذا الملف مرة واحدة من Supabase SQL Editor داخل مشروع ابن فارس.
-- الملف آمن للتشغيل المتكرر (idempotent).
-- ============================================================

create table if not exists public.ibnfaris_scope_log (
  id bigserial primary key,
  created_at timestamptz default now(),
  user_hash text,
  question text,
  decision text check (decision in ('in', 'out', 'unclear')),
  page_type text,
  model text
);

comment on table public.ibnfaris_scope_log is
  'سجل قرارات نطاق ابن فارس (in/out/unclear) للمراقبة فقط. لا يقرأه إلا service_role عبر دالة الحافة؛ RLS مفعّل بلا سياسات لـ anon أو authenticated.';
comment on column public.ibnfaris_scope_log.user_hash is
  'معرّف المستخدم في Supabase Auth (UUID)؛ اسم تاريخي فقط ولا يمثّل IP.';
comment on column public.ibnfaris_scope_log.question is
  'السؤال الحالي مقتطعًا إلى 400 حرف، بلا نص المحادثة كاملة.';

create index if not exists ibnfaris_scope_log_created_at_idx
  on public.ibnfaris_scope_log (created_at desc);

alter table public.ibnfaris_scope_log enable row level security;

-- لا سياسات لـ anon أو authenticated: الوصول الخدمي فقط.
revoke all on public.ibnfaris_scope_log from public, anon, authenticated;
grant select, insert on public.ibnfaris_scope_log to service_role;
grant usage, select on sequence public.ibnfaris_scope_log_id_seq to service_role;

notify pgrst, 'reload schema';
