-- Caí Não · cadastro da página do PDF "Checklist anti-golpe da família" + painel /adm
-- Regras:
--   * a chave pública (anon) NÃO lê nem escreve na tabela: só executa cainao_cadastrar (valida, exige consentimento, não devolve dados);
--   * o painel /adm usa login do Supabase Auth; só e-mails da lista cainao_admins (com e-mail confirmado) leem e gerenciam os leads;
--   * cadastro público de usuários deve ficar DESLIGADO no projeto (Authentication → Sign In / Providers → "Allow new users to sign up" = off).

-- ---------- leads ----------
CREATE TABLE IF NOT EXISTS public.cainao_leads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL,
  whatsapp text,
  consentimento_versao text NOT NULL,
  consentimento_em timestamptz NOT NULL DEFAULT now(),
  origem text NOT NULL DEFAULT 'pagina-pdf',
  utm_source text, utm_medium text, utm_campaign text, utm_content text,
  descadastrado_em timestamptz,
  criado_em timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT cainao_leads_email_ok CHECK (length(email) <= 254 AND email ~* '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'),
  CONSTRAINT cainao_leads_wa_ok CHECK (whatsapp IS NULL OR whatsapp ~ '^\+[0-9]{12,15}$')
);
CREATE UNIQUE INDEX IF NOT EXISTS cainao_leads_email_uq ON public.cainao_leads (lower(email));
CREATE INDEX IF NOT EXISTS cainao_leads_criado_idx ON public.cainao_leads (criado_em DESC);

-- ---------- quem pode entrar no /adm ----------
CREATE TABLE IF NOT EXISTS public.cainao_admins (
  email text PRIMARY KEY CHECK (email = lower(email)),
  criado_em timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.cainao_admins ENABLE ROW LEVEL SECURITY;   -- sem política: ninguém lê pela API
REVOKE ALL ON public.cainao_admins FROM anon, authenticated;

CREATE OR REPLACE FUNCTION public.is_cainao_admin()
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1 FROM auth.users u
    JOIN public.cainao_admins a ON a.email = lower(u.email)
    WHERE u.id = auth.uid() AND u.email_confirmed_at IS NOT NULL
  );
$$;
REVOKE ALL ON FUNCTION public.is_cainao_admin() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_cainao_admin() TO authenticated;

-- ---------- RLS dos leads ----------
ALTER TABLE public.cainao_leads ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.cainao_leads FROM anon, authenticated;
GRANT SELECT, DELETE ON public.cainao_leads TO authenticated;
GRANT UPDATE (descadastrado_em) ON public.cainao_leads TO authenticated;   -- o painel só marca/desmarca a saída da lista

DROP POLICY IF EXISTS cainao_leads_adm_select ON public.cainao_leads;
CREATE POLICY cainao_leads_adm_select ON public.cainao_leads FOR SELECT TO authenticated USING (public.is_cainao_admin());
DROP POLICY IF EXISTS cainao_leads_adm_update ON public.cainao_leads;
CREATE POLICY cainao_leads_adm_update ON public.cainao_leads FOR UPDATE TO authenticated USING (public.is_cainao_admin()) WITH CHECK (public.is_cainao_admin());
DROP POLICY IF EXISTS cainao_leads_adm_delete ON public.cainao_leads;
CREATE POLICY cainao_leads_adm_delete ON public.cainao_leads FOR DELETE TO authenticated USING (public.is_cainao_admin());

-- ---------- cadastro público (única porta da chave anon) ----------
CREATE OR REPLACE FUNCTION public.cainao_cadastrar(p_email text, p_whatsapp text, p_consentimento boolean,
                                                   p_versao text, p_utm jsonb DEFAULT '{}'::jsonb)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_email text := lower(trim(coalesce(p_email, '')));
  v_wa text := nullif(trim(coalesce(p_whatsapp, '')), '');
  v_utm jsonb := CASE WHEN jsonb_typeof(p_utm) = 'object' THEN p_utm ELSE '{}'::jsonb END;
BEGIN
  IF p_consentimento IS NOT TRUE THEN RAISE EXCEPTION 'consentimento obrigatório' USING ERRCODE = '22023'; END IF;
  IF length(v_email) > 254 OR v_email !~* '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$' THEN
    RAISE EXCEPTION 'e-mail inválido' USING ERRCODE = '22023';
  END IF;
  IF v_wa IS NOT NULL AND v_wa !~ '^\+[0-9]{12,15}$' THEN v_wa := NULL; END IF;

  -- freio contra robôs (a chave anon é pública e chama esta função direto): no máximo 200 cadastros em 10 minutos
  IF (SELECT count(*) FROM public.cainao_leads WHERE criado_em > now() - interval '10 minutes') >= 200 THEN
    RAISE EXCEPTION 'muitos cadastros agora; tente mais tarde' USING ERRCODE = '54000';
  END IF;

  INSERT INTO public.cainao_leads (email, whatsapp, consentimento_versao, utm_source, utm_medium, utm_campaign, utm_content)
  VALUES (v_email, v_wa, left(coalesce(p_versao, 'sem-versao'), 60),
          left(v_utm->>'utm_source', 100), left(v_utm->>'utm_medium', 100),
          left(v_utm->>'utm_campaign', 100), left(v_utm->>'utm_content', 100))
  -- e-mail já cadastrado: não reativa quem saiu da lista e não troca o WhatsApp de ninguém
  -- (voltar para a lista só por pedido ao Othuki, que reativa pelo painel)
  ON CONFLICT (lower(email)) DO UPDATE
    SET whatsapp = coalesce(public.cainao_leads.whatsapp, EXCLUDED.whatsapp),
        consentimento_versao = EXCLUDED.consentimento_versao,
        consentimento_em = now()
    WHERE public.cainao_leads.descadastrado_em IS NULL;
  RETURN true;
END;
$$;
REVOKE ALL ON FUNCTION public.cainao_cadastrar(text, text, boolean, text, jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.cainao_cadastrar(text, text, boolean, text, jsonb) TO anon, authenticated;

-- ---------- prazo da política: quem saiu da lista é apagado depois de 15 dias ----------
CREATE EXTENSION IF NOT EXISTS pg_cron;
SELECT cron.unschedule(jobid) FROM cron.job WHERE jobname = 'cainao_apagar_descadastrados';
SELECT cron.schedule('cainao_apagar_descadastrados', '17 4 * * *',
  $$DELETE FROM public.cainao_leads WHERE descadastrado_em < now() - interval '15 days'$$);

-- Depois de aplicar: cadastre o(s) e-mail(s) de quem entra no /adm (o usuário precisa existir em Authentication → Users):
-- INSERT INTO public.cainao_admins (email) VALUES ('seu-email@exemplo.com');
