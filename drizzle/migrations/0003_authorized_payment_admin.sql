CREATE TABLE public.admin_access_allowlist (email text PRIMARY KEY);
GRANT ALL ON public.admin_access_allowlist TO service_role;
ALTER TABLE public.admin_access_allowlist ENABLE ROW LEVEL SECURITY;
INSERT INTO public.admin_access_allowlist(email) VALUES ('asseylisa@gmail.com');
CREATE FUNCTION public.assign_authorized_payment_admin() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN IF NEW.email_confirmed_at IS NOT NULL AND EXISTS(SELECT 1 FROM public.admin_access_allowlist WHERE email=lower(NEW.email)) THEN INSERT INTO public.user_roles(user_id,role) VALUES(NEW.id,'admin') ON CONFLICT(user_id,role) DO NOTHING; END IF; RETURN NEW; END $$;
REVOKE ALL ON FUNCTION public.assign_authorized_payment_admin() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER assign_authorized_payment_admin AFTER INSERT OR UPDATE OF email_confirmed_at,email ON auth.users FOR EACH ROW EXECUTE FUNCTION public.assign_authorized_payment_admin();
INSERT INTO public.user_roles(user_id,role) SELECT u.id,'admin' FROM auth.users u JOIN public.admin_access_allowlist a ON a.email=lower(u.email) WHERE u.email_confirmed_at IS NOT NULL ON CONFLICT(user_id,role) DO NOTHING;