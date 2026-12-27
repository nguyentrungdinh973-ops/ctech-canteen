-- =========================================================================
-- CTECH CANTEEN — Đăng nhập Google + bắt buộc số điện thoại trước khi đặt món
--                 + nhân viên / Admin đóng mở cửa trong ngày
-- Chạy trong Supabase Dashboard > SQL Editor, SAU canteen_schema.sql.
-- Chạy lại nhiều lần vẫn an toàn. Có lỗi giữa chừng thì không thay đổi gì.
-- =========================================================================

begin;

-- 1. Google không cung cấp số điện thoại, nên hồ sơ mới được phép để trống.
--    Ràng buộc 10 số bắt đầu bằng 0 và chống trùng số vẫn giữ nguyên.
alter table public.canteen_profiles alter column phone drop not null;

-- 2. Tạo hồ sơ khi có tài khoản mới (cả Google lẫn Gmail + mật khẩu)
create or replace function private.canteen_profile_on_signup()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  v_name text := left(btrim(coalesce(nullif(btrim(v_meta ->> 'full_name'), ''), v_meta ->> 'name', '')), 80);
  v_phone text := v_meta ->> 'phone';
begin
  if new.email is null then
    return new;
  end if;
  -- Số sai hoặc trùng thì để trống, khách nhập lại khi đặt món. Không chặn đăng ký,
  -- vì bảng auth.users dùng chung với dự án khác.
  if v_phone is null or v_phone !~ '^0[0-9]{9}$'
     or exists (select 1 from public.canteen_profiles p where p.phone = v_phone) then
    v_phone := null;
  end if;
  insert into public.canteen_profiles (id, full_name, email, phone, student_code)
  values (
    new.id,
    case when char_length(v_name) >= 2 then v_name else 'Khách hàng' end,
    lower(new.email),
    v_phone,
    left(coalesce(v_meta ->> 'student_code', ''), 30)
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

-- Gỡ trigger cũ (bản cũ đòi số điện thoại nên chặn tài khoản Google).
-- Hàm cũ vẫn còn trong database, chỉ không được gọi nữa.
do $$
declare
  r record;
begin
  for r in
    select t.tgname, p.prosrc, p.oid::regprocedure as fn
    from pg_trigger t
    join pg_proc p on p.oid = t.tgfoid
    where t.tgrelid = 'auth.users'::regclass
      and not t.tgisinternal
      and (t.tgtype & 4) <> 0  -- chỉ trigger INSERT
      and p.prosrc ilike '%canteen_profiles%'
  loop
    if r.prosrc ~* 'insert\s+into\s+(?!\s|("?public"?\.)?"?canteen_)' then
      raise exception 'Trigger % (hàm %) còn ghi vào bảng ngoài canteen, cần sửa tay để không ảnh hưởng dự án khác.', r.tgname, r.fn;
    end if;
    execute format('drop trigger %I on auth.users', r.tgname);
  end loop;
end;
$$;

create trigger canteen_profile_on_signup
  after insert on auth.users
  for each row execute function private.canteen_profile_on_signup();

-- Người khác có thể đăng ký trước bằng Gmail của khách mà không xác nhận được. Khi chủ Gmail thật
-- đăng nhập Google, Supabase xóa mật khẩu đó; ở đây xóa nốt tên và số điện thoại lạ trong hồ sơ.
create or replace function private.canteen_reset_unconfirmed_profile()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_name text := left(btrim(coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', '')), 80);
begin
  if not coalesce(new.raw_app_meta_data -> 'providers' ? 'email', true) then
    update public.canteen_profiles
    set full_name = case when char_length(v_name) >= 2 then v_name else 'Khách hàng' end,
        phone = null,
        student_code = ''
    where id = new.id;
  end if;
  return new;
end;
$$;

drop trigger if exists canteen_reset_unconfirmed_profile on auth.users;
create trigger canteen_reset_unconfirmed_profile
  after update of email_confirmed_at on auth.users
  for each row
  when (old.email_confirmed_at is null and new.email_confirmed_at is not null)
  execute function private.canteen_reset_unconfirmed_profile();

-- 3. Khách tự cập nhật số điện thoại của chính mình
create or replace function public.canteen_update_my_phone(p_phone text)
returns public.canteen_profiles
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_profile public.canteen_profiles;
begin
  if p_phone is null or p_phone !~ '^0[0-9]{9}$' then
    raise exception 'Số điện thoại phải gồm đúng 10 chữ số và bắt đầu bằng số 0.';
  end if;

  update public.canteen_profiles
  set phone = p_phone
  where id = (select auth.uid()) and is_active
  returning * into v_profile;

  if not found then
    raise exception 'Vui lòng đăng nhập lại để cập nhật số điện thoại.';
  end if;
  return v_profile;
exception
  when unique_violation then
    raise exception 'Số điện thoại này đã thuộc về tài khoản khác. Hãy dùng số khác hoặc đăng nhập tài khoản cũ.';
end;
$$;

revoke all on function public.canteen_update_my_phone(text) from public, anon;
grant execute on function public.canteen_update_my_phone(text) to authenticated;

-- 4. Máy chủ từ chối đơn của tài khoản chưa có số điện thoại, kể cả khi bỏ qua giao diện web
create or replace function private.canteen_require_phone_for_order()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (
    select 1 from public.canteen_profiles p
    where p.id = new.user_id and p.phone is not null
  ) then
    raise exception 'Vui lòng cập nhật số điện thoại trước khi đặt món.';
  end if;
  return new;
end;
$$;

drop trigger if exists canteen_require_phone_for_order on public.canteen_orders;
create trigger canteen_require_phone_for_order
  before insert on public.canteen_orders
  for each row execute function private.canteen_require_phone_for_order();

-- 5. Nhân viên / Admin đóng hoặc mở cửa cho riêng một ngày, qua ngày sau tự về theo lịch.
--    Quyền sửa dùng lại policy sẵn có của bảng: khách chỉ xem, nhân viên và Admin mới sửa được.
alter table public.canteen_daily_notes
  add column if not exists open_override text check (open_override in ('open', 'closed')),
  add column if not exists open_override_date date;

notify pgrst, 'reload schema';

commit;
