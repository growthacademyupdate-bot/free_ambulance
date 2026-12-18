drop policy "settings_select" on public.platform_settings;
create policy "settings_select" on public.platform_settings for select to authenticated
  using ((select public.is_admin()));