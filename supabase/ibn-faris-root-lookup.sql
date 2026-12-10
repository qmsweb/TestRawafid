-- ============================================================
-- ابن فارس — البحث عن مادة في «معجم مقاييس اللغة»
-- ============================================================
-- يعيد مقاطع المعجم التي تبدأ بها مادة الجذر على صيغة ابن فارس:
-- «( جبر ) الجيم والباء والراء أصل واحد...»
-- الاعتماد على أسماء الحروف لا على الرسم، لأن نص المقاييس يصرّح بها.
-- ============================================================

create or replace function public.lookup_maqayis_root(p_root text)
returns table (
  id bigint,
  book text,
  chapter text,
  page integer,
  content text,
  score double precision
)
language plpgsql
stable
set search_path to 'public', 'extensions'
as $$
declare
  letters text[];
  names text[];
  phrase text;
  compact text;
begin
  -- نطبّع الجذر: حروف عربية فقط، بلا تشكيل ولا مسافات.
  compact := regexp_replace(
    translate(coalesce(p_root, ''), 'أإآىةؤئ', 'ااايهوه'),
    '[^ء-ي]', '', 'g'
  );
  if char_length(compact) < 2 or char_length(compact) > 4 then
    return;
  end if;

  letters := regexp_split_to_array(compact, '');
  select array_agg(
    case letter
      when 'ا' then 'الألف' when 'ب' then 'الباء' when 'ت' then 'التاء'
      when 'ث' then 'الثاء' when 'ج' then 'الجيم' when 'ح' then 'الحاء'
      when 'خ' then 'الخاء' when 'د' then 'الدال' when 'ذ' then 'الذال'
      when 'ر' then 'الراء' when 'ز' then 'الزاي' when 'س' then 'السين'
      when 'ش' then 'الشين' when 'ص' then 'الصاد' when 'ض' then 'الضاد'
      when 'ط' then 'الطاء' when 'ظ' then 'الظاء' when 'ع' then 'العين'
      when 'غ' then 'الغين' when 'ف' then 'الفاء' when 'ق' then 'القاف'
      when 'ك' then 'الكاف' when 'ل' then 'اللام' when 'م' then 'الميم'
      when 'ن' then 'النون' when 'ه' then 'الهاء' when 'و' then 'الواو'
      when 'ي' then 'الياء' when 'ء' then 'الهمزة'
      else letter
    end
    order by ordinality
  ) into names
  from unnest(letters) with ordinality as t(letter, ordinality);

  phrase := array_to_string(names, ' و');

  return query
  select
    c.id,
    c.book,
    c.chapter,
    c.page,
    case
      when position(phrase in c.content) > 0 then
        substring(c.content from greatest(position(phrase in c.content) - 120, 1) for 900)
      else
        substring(c.content from greatest(position('(' || compact || ')' in c.content) - 80, 1) for 900)
    end as content,
    1.0::double precision as score
  from public.knowledge_chunks c
  where c.book = 'معجم مقاييس اللغة — ابن فارس'
    and (
      c.content like '%' || phrase || '%'
      or c.content like '%(' || compact || ')%'
    )
  limit 2;
end;
$$;

comment on function public.lookup_maqayis_root(text) is
  'يعيد مقطع مادة الجذر من مقاييس اللغة اعتمادًا على أسماء الحروف التي يصرّح بها ابن فارس.';

revoke all on function public.lookup_maqayis_root(text) from public, anon, authenticated;
grant execute on function public.lookup_maqayis_root(text) to service_role;
