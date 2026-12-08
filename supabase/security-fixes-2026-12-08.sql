-- 2026-12-08: the AI-result save functions are called only by edge functions
-- with the service role key. They already refuse a wrong secret; closing them
-- to the public roles removes a guessable endpoint altogether.
revoke execute on function public.save_listing_ai_check(bigint, text[], boolean, text, text) from public, anon, authenticated;
revoke execute on function public.save_listing_keywords(bigint, text, text) from public, anon, authenticated;
revoke execute on function public.save_listing_localization(bigint, text, text, text, text, text, text) from public, anon, authenticated;
grant execute on function public.save_listing_ai_check(bigint, text[], boolean, text, text) to service_role;
grant execute on function public.save_listing_keywords(bigint, text, text) to service_role;
grant execute on function public.save_listing_localization(bigint, text, text, text, text, text, text) to service_role;
