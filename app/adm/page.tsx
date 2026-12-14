"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";

type Lead = {
  id: string; email: string; whatsapp: string | null; consentimento_em: string; consentimento_versao: string;
  utm_source: string | null; utm_medium: string | null; utm_campaign: string | null; utm_content: string | null;
  descadastrado_em: string | null; criado_em: string;
};
type Filtro = "todos" | "ativos" | "sairam" | "whats";
const POR_PAGINA = 50;

const dt = (s: string) => new Date(s).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });
const waFmt = (w: string | null) => (w ? w.replace(/^\+55(\d{2})(\d{4,5})(\d{4})$/, "($1) $2-$3") : "");

export default function Adm() {
  const [sessao, setSessao] = useState<Session | null>(null);
  const [carregado, setCarregado] = useState(false);
  const [admin, setAdmin] = useState<boolean | null>(null);

  useEffect(() => {
    const sb = supabase();
    sb.auth.getSession().then(({ data }) => { setSessao(data.session); setCarregado(true); });
    const { data: sub } = sb.auth.onAuthStateChange((_e, s) => setSessao(s));
    return () => sub.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!sessao) { setAdmin(null); return; }
    supabase().rpc("is_cainao_admin").then(({ data, error }) => setAdmin(!error && data === true));
  }, [sessao]);

  if (!carregado) return <Casca><p className="text-mut">Carregando…</p></Casca>;
  if (!sessao) return <Casca><Login /></Casca>;
  if (admin === null) return <Casca><p className="text-mut">Verificando acesso…</p></Casca>;
  if (!admin) return (
    <Casca>
      <div className="mx-auto max-w-sm rounded-2xl border border-linha bg-card p-6 text-center">
        <p className="mb-4">Este usuário não tem acesso ao painel.</p>
        <button onClick={() => supabase().auth.signOut()} className="rounded-lg bg-am px-4 py-2 font-bold text-black">Sair</button>
      </div>
    </Casca>
  );
  return <Casca larga email={sessao.user.email}><Painel /></Casca>;
}

function Casca({ children, larga, email }: { children: React.ReactNode; larga?: boolean; email?: string }) {
  return (
    <main className={`relative z-10 mx-auto px-4 pb-16 pt-6 ${larga ? "max-w-[1200px]" : "max-w-[1040px]"}`}>
      <header className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/img/logo-amarela-transparente.png" alt="Caí Não" className="h-8 w-auto" width={300} height={84} />
          <span className="rounded bg-am px-2 py-0.5 text-xs font-black uppercase tracking-widest text-black">Leads</span>
        </div>
        {email && (
          <div className="flex items-center gap-3 text-sm text-mut">
            <span className="hidden sm:inline">{email}</span>
            <button onClick={() => supabase().auth.signOut()} className="rounded-lg border border-linha px-3 py-1.5 text-br hover:border-am">Sair</button>
          </div>
        )}
      </header>
      {children}
    </main>
  );
}

function Login() {
  const [email, setEmail] = useState(""), [senha, setSenha] = useState("");
  const [erro, setErro] = useState(""), [enviando, setEnviando] = useState(false);
  async function entrar(e: React.FormEvent) {
    e.preventDefault(); setErro(""); setEnviando(true);
    const { error } = await supabase().auth.signInWithPassword({ email: email.trim(), password: senha });
    setEnviando(false);
    if (error) setErro("E-mail ou senha incorretos.");
  }
  return (
    <motion.form onSubmit={entrar} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
      className="mx-auto mt-10 max-w-sm rounded-2xl border border-linha bg-card p-6">
      <h1 className="mb-4 text-2xl font-black uppercase">Entrar no painel</h1>
      <label className="mb-1 block text-sm font-bold" htmlFor="e">E-mail</label>
      <input id="e" type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required
        className="mb-3 w-full rounded-lg border border-[#3a3a46] bg-[#0f0f13] px-3 py-2.5 outline-none focus:border-am" />
      <label className="mb-1 block text-sm font-bold" htmlFor="s">Senha</label>
      <input id="s" type="password" autoComplete="current-password" value={senha} onChange={(e) => setSenha(e.target.value)} required
        className="mb-4 w-full rounded-lg border border-[#3a3a46] bg-[#0f0f13] px-3 py-2.5 outline-none focus:border-am" />
      <button disabled={enviando} className="w-full rounded-lg bg-am py-3 font-black uppercase text-black disabled:opacity-60">{enviando ? "Entrando…" : "Entrar"}</button>
      <p role="status" className="mt-3 min-h-[1.2em] text-sm text-[#ff8a8e]">{erro}</p>
    </motion.form>
  );
}

function Painel() {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [total, setTotal] = useState(0);
  const [pagina, setPagina] = useState(0);
  const [busca, setBusca] = useState("");
  const [filtro, setFiltro] = useState<Filtro>("todos");
  const [contas, setContas] = useState({ total: 0, semana: 0, whats: 0, sairam: 0 });
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");
  const [excluir, setExcluir] = useState<Lead | null>(null);
  const [aviso, setAviso] = useState("");

  const consulta = useCallback((sel = "*", opts?: { count?: "exact"; head?: boolean }) => {
    let q = supabase().from("cainao_leads").select(sel, opts);
    const b = busca.trim().replace(/[%,()]/g, "");
    if (b) q = q.or(`email.ilike.%${b}%,whatsapp.ilike.%${b.replace(/\D/g, "") || b}%,utm_content.ilike.%${b}%`);
    if (filtro === "ativos") q = q.is("descadastrado_em", null);
    if (filtro === "sairam") q = q.not("descadastrado_em", "is", null);
    if (filtro === "whats") q = q.not("whatsapp", "is", null).is("descadastrado_em", null);
    return q;
  }, [busca, filtro]);

  const carregar = useCallback(async () => {
    setCarregando(true); setErro("");
    const { data, count, error } = await consulta("*", { count: "exact" })
      .order("criado_em", { ascending: false }).range(pagina * POR_PAGINA, pagina * POR_PAGINA + POR_PAGINA - 1);
    if (error) setErro("Não foi possível carregar os leads.");
    else { setLeads((data ?? []) as unknown as Lead[]); setTotal(count ?? 0); }
    setCarregando(false);
  }, [consulta, pagina]);

  const contar = useCallback(async () => {
    const sb = supabase(), base = () => sb.from("cainao_leads").select("id", { count: "exact", head: true });
    const semana = new Date(Date.now() - 7 * 864e5).toISOString();
    const [t, s, w, d] = await Promise.all([
      base(), base().gte("criado_em", semana), base().not("whatsapp", "is", null).is("descadastrado_em", null), base().not("descadastrado_em", "is", null),
    ]);
    setContas({ total: t.count ?? 0, semana: s.count ?? 0, whats: w.count ?? 0, sairam: d.count ?? 0 });
  }, []);

  useEffect(() => { const t = setTimeout(carregar, 250); return () => clearTimeout(t); }, [carregar]);
  useEffect(() => { contar(); }, [contar]);
  useEffect(() => { setPagina(0); }, [busca, filtro]);
  useEffect(() => { if (!aviso) return; const t = setTimeout(() => setAviso(""), 2500); return () => clearTimeout(t); }, [aviso]);

  async function alternarSaida(l: Lead) {
    const valor = l.descadastrado_em ? null : new Date().toISOString();
    const { error } = await supabase().from("cainao_leads").update({ descadastrado_em: valor }).eq("id", l.id);
    if (error) return setAviso("Não foi possível alterar.");
    setLeads((ls) => ls.map((x) => (x.id === l.id ? { ...x, descadastrado_em: valor } : x)));
    setAviso(valor ? "Marcado como fora da lista." : "Voltou para a lista.");
    contar();
  }

  async function confirmarExclusao() {
    if (!excluir) return;
    const { error } = await supabase().from("cainao_leads").delete().eq("id", excluir.id);
    setExcluir(null);
    if (error) return setAviso("Não foi possível excluir.");
    setAviso("Cadastro excluído.");
    carregar(); contar();
  }

  async function exportar() {
    const linhas: Lead[] = [];
    for (let de = 0; ; de += 1000) {
      const { data, error } = await consulta().order("criado_em", { ascending: false }).range(de, de + 999);
      if (error) return setAviso("Não foi possível exportar.");
      linhas.push(...((data ?? []) as unknown as Lead[]));
      if (!data || data.length < 1000) break;
    }
    const cab = ["email", "whatsapp", "cadastro", "consentimento_em", "versao", "utm_source", "utm_medium", "utm_campaign", "utm_content", "saiu_da_lista_em"];
    const esc = (v: string | null) => { const s = v ?? ""; const t = /^[=+\-@\t\r]/.test(s) ? "'" + s : s; return `"${t.replace(/"/g, '""')}"`; };
    const csv = [cab.join(";"), ...linhas.map((l) => [l.email, l.whatsapp, l.criado_em, l.consentimento_em, l.consentimento_versao, l.utm_source, l.utm_medium, l.utm_campaign, l.utm_content, l.descadastrado_em].map(esc).join(";"))].join("\r\n");
    const url = URL.createObjectURL(new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: `cainao-leads-${new Date().toISOString().slice(0, 10)}.csv` });
    a.click(); URL.revokeObjectURL(url);
  }

  const paginas = Math.max(1, Math.ceil(total / POR_PAGINA));
  const cartoes = useMemo(() => [
    { r: "Total", v: contas.total }, { r: "Últimos 7 dias", v: contas.semana }, { r: "Com WhatsApp (ativos)", v: contas.whats }, { r: "Saíram da lista", v: contas.sairam },
  ], [contas]);

  return (
    <>
      <div className="mb-5 grid grid-cols-2 gap-3 md:grid-cols-4">
        {cartoes.map((c, k) => (
          <motion.div key={c.r} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: k * 0.06 }}
            className="rounded-xl border border-linha bg-card p-4">
            <div className="text-3xl font-black text-am">{c.v.toLocaleString("pt-BR")}</div>
            <div className="text-sm text-mut">{c.r}</div>
          </motion.div>
        ))}
      </div>

      <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-center">
        <input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar por e-mail, WhatsApp ou vídeo (utm_content)"
          className="w-full flex-1 rounded-lg border border-[#3a3a46] bg-[#0f0f13] px-3 py-2.5 outline-none focus:border-am" />
        <div className="flex flex-wrap gap-2">
          {([["todos", "Todos"], ["ativos", "Ativos"], ["whats", "Com WhatsApp"], ["sairam", "Saíram"]] as [Filtro, string][]).map(([f, r]) => (
            <button key={f} onClick={() => setFiltro(f)}
              className={`rounded-lg border px-3 py-2 text-sm font-bold transition ${filtro === f ? "border-am bg-am text-black" : "border-linha text-br hover:border-am"}`}>{r}</button>
          ))}
          <button onClick={exportar} className="rounded-lg border border-am px-3 py-2 text-sm font-bold text-am hover:bg-am hover:text-black">Exportar CSV</button>
        </div>
      </div>

      {erro && <p className="mb-3 text-[#ff8a8e]">{erro}</p>}

      {/* tabela no computador */}
      <div className="hidden overflow-x-auto rounded-xl border border-linha md:block">
        <table className="w-full text-sm">
          <thead className="bg-card text-left text-xs uppercase tracking-wider text-mut">
            <tr><th className="p-3">E-mail</th><th className="p-3">WhatsApp</th><th className="p-3">Cadastro</th><th className="p-3">Origem</th><th className="p-3">Situação</th><th className="p-3 text-right">Ações</th></tr>
          </thead>
          <tbody>
            {leads.map((l) => (
              <tr key={l.id} className="border-t border-linha hover:bg-white/[.02]">
                <td className="p-3 font-semibold">{l.email}</td>
                <td className="p-3">{waFmt(l.whatsapp) || <span className="text-mut">—</span>}</td>
                <td className="p-3 text-mut">{dt(l.criado_em)}</td>
                <td className="p-3 text-mut">{[l.utm_source, l.utm_content].filter(Boolean).join(" · ") || "direto"}</td>
                <td className="p-3">{l.descadastrado_em ? <span className="rounded bg-[#3a1416] px-2 py-0.5 text-xs font-bold text-[#ff8a8e]">saiu</span> : <span className="rounded bg-[#163a1f] px-2 py-0.5 text-xs font-bold text-[#7fe39a]">ativo</span>}</td>
                <td className="p-3 text-right">
                  <button onClick={() => alternarSaida(l)} className="mr-2 rounded-md border border-linha px-2.5 py-1 hover:border-am">{l.descadastrado_em ? "Reativar" : "Tirar da lista"}</button>
                  <button onClick={() => setExcluir(l)} className="rounded-md border border-[#5a1d22] px-2.5 py-1 text-[#ff8a8e] hover:bg-[#3a1416]">Excluir</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* cartões no celular */}
      <div className="space-y-2 md:hidden">
        {leads.map((l) => (
          <div key={l.id} className="rounded-xl border border-linha bg-card p-3 text-sm">
            <div className="flex items-start justify-between gap-2">
              <b className="break-all">{l.email}</b>
              {l.descadastrado_em ? <span className="rounded bg-[#3a1416] px-2 py-0.5 text-xs font-bold text-[#ff8a8e]">saiu</span> : <span className="rounded bg-[#163a1f] px-2 py-0.5 text-xs font-bold text-[#7fe39a]">ativo</span>}
            </div>
            <div className="mt-1 text-mut">{waFmt(l.whatsapp) || "sem WhatsApp"} · {dt(l.criado_em)}</div>
            <div className="text-mut">{[l.utm_source, l.utm_content].filter(Boolean).join(" · ") || "direto"}</div>
            <div className="mt-2 flex gap-2">
              <button onClick={() => alternarSaida(l)} className="flex-1 rounded-md border border-linha py-1.5">{l.descadastrado_em ? "Reativar" : "Tirar da lista"}</button>
              <button onClick={() => setExcluir(l)} className="flex-1 rounded-md border border-[#5a1d22] py-1.5 text-[#ff8a8e]">Excluir</button>
            </div>
          </div>
        ))}
      </div>

      {!carregando && leads.length === 0 && <p className="py-10 text-center text-mut">Nenhum lead encontrado.</p>}
      {carregando && <p className="py-6 text-center text-mut">Carregando…</p>}

      <div className="mt-4 flex items-center justify-between text-sm text-mut">
        <span>{total.toLocaleString("pt-BR")} resultado(s)</span>
        <div className="flex items-center gap-2">
          <button disabled={pagina === 0} onClick={() => setPagina((p) => p - 1)} className="rounded-md border border-linha px-3 py-1.5 disabled:opacity-40">←</button>
          <span>{pagina + 1} / {paginas}</span>
          <button disabled={pagina + 1 >= paginas} onClick={() => setPagina((p) => p + 1)} className="rounded-md border border-linha px-3 py-1.5 disabled:opacity-40">→</button>
        </div>
      </div>

      <AnimatePresence>
        {excluir && (
          <motion.div className="fixed inset-0 z-50 grid place-items-center bg-black/70 p-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <motion.div role="dialog" aria-modal className="w-full max-w-sm rounded-2xl border border-linha bg-card p-6" initial={{ scale: 0.92 }} animate={{ scale: 1 }} exit={{ scale: 0.92 }}>
              <h2 className="mb-2 text-xl font-black">Excluir cadastro?</h2>
              <p className="mb-5 break-all text-sm text-[#cfcfd6]">{excluir.email} será apagado de vez (pedido de exclusão da LGPD). “Tirar da lista” para de enviar na hora e apaga o cadastro sozinho depois de 15 dias.</p>
              <div className="flex gap-2">
                <button onClick={() => setExcluir(null)} className="flex-1 rounded-lg border border-linha py-2">Cancelar</button>
                <button onClick={confirmarExclusao} className="flex-1 rounded-lg bg-vm py-2 font-bold text-white">Excluir</button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {aviso && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 20 }}
            className="fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-lg bg-am px-4 py-2 font-bold text-black shadow-lg">{aviso}</motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
