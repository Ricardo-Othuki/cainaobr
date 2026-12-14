"use client";
import { useState } from "react";
import { AnimatePresence, motion, useAnimationControls } from "framer-motion";
import { supabase } from "@/lib/supabase";

const VERSAO = "pdf-checklist-v1-2026-12";

/** Normaliza o WhatsApp digitado para +55DDDNÚMERO (ou null). */
function normalizaWa(bruto: string): string | null | "invalido" {
  let d = bruto.replace(/\D/g, "");
  if (!d) return null;
  if (d.length >= 12 && d.startsWith("55")) d = d.slice(2);
  if (d.length < 10 || d.length > 11) return "invalido";
  return "+55" + d;
}

export default function Formulario() {
  const [email, setEmail] = useState("");
  const [wa, setWa] = useState("");
  const [ok, setOk] = useState(false);
  const [site, setSite] = useState("");      // armadilha para robôs (campo escondido)
  const [erro, setErro] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [pronto, setPronto] = useState(false);
  const tremor = useAnimationControls();

  function falha(t: string) {
    setErro(t);
    tremor.start({ x: [0, -10, 10, -6, 6, 0], transition: { duration: 0.4 } });
  }

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setErro("");
    if (site) { setPronto(true); return; }
    const em = email.trim().toLowerCase();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em) || em.length > 254) return falha("Confira o e-mail.");
    const w = normalizaWa(wa);
    if (w === "invalido") return falha("Confira o WhatsApp, com DDD.");
    if (!ok) return falha("Marque a caixa de consentimento para receber o PDF.");
    const utm: Record<string, string> = {};
    new URLSearchParams(window.location.search).forEach((v, k) => {
      if (/^utm_(source|medium|campaign|content)$/.test(k)) utm[k] = v.slice(0, 100);
    });
    setEnviando(true);
    try {
      const { error } = await supabase().rpc("cainao_cadastrar", {
        p_email: em, p_whatsapp: w, p_consentimento: true, p_versao: VERSAO, p_utm: utm,
      });
      if (error) throw error;
      setPronto(true);
    } catch {
      falha("Não deu para enviar agora. Tente de novo em instantes.");
    } finally {
      setEnviando(false);
    }
  }

  const campo = "mb-3.5 w-full rounded-[10px] border border-[#3a3a46] bg-[#0f0f13] px-3.5 py-3 text-base text-br outline-none transition focus:border-am focus:ring-2 focus:ring-am/40";

  return (
    <AnimatePresence mode="wait">
      {!pronto ? (
        <motion.form key="form" onSubmit={enviar} noValidate animate={tremor}
          exit={{ opacity: 0, scale: 0.96, transition: { duration: 0.2 } }}
          className="rounded-2xl border border-linha bg-card p-5">
          <label htmlFor="email" className="mb-1.5 block text-[.95rem] font-bold">Seu e-mail</label>
          <input id="email" type="email" autoComplete="email" maxLength={254} required placeholder="voce@exemplo.com"
            value={email} onChange={(e) => setEmail(e.target.value)} className={campo} />
          <label htmlFor="wa" className="mb-1.5 block text-[.95rem] font-bold">WhatsApp <small className="font-normal text-mut">(opcional)</small></label>
          <input id="wa" type="tel" inputMode="tel" autoComplete="tel" maxLength={20} placeholder="(11) 91234-5678"
            value={wa} onChange={(e) => setWa(e.target.value)} className={campo} />
          <div aria-hidden className="absolute -left-[9999px] h-px w-px overflow-hidden">
            <label htmlFor="site">Não preencha</label>
            <input id="site" tabIndex={-1} autoComplete="off" value={site} onChange={(e) => setSite(e.target.value)} />
          </div>
          <label className="mb-4 mt-0.5 flex cursor-pointer items-start gap-2.5 text-sm text-[#cfcfd6]">
            <input type="checkbox" checked={ok} onChange={(e) => setOk(e.target.checked)} className="mt-1 h-[18px] w-[18px] flex-none accent-am" />
            <span>
              Aceito receber o PDF e novidades do Caí Não por e-mail (e por WhatsApp, se eu informei). Posso sair da lista quando quiser. Li a{" "}
              <a href="/privacidade" className="text-am underline underline-offset-2">política de privacidade</a>.
            </span>
          </label>
          <motion.button type="submit" disabled={enviando} whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
            className="relative w-full overflow-hidden rounded-[10px] bg-am py-3.5 text-[1.05rem] font-black uppercase tracking-wide text-black disabled:cursor-wait disabled:opacity-60">
            <motion.span aria-hidden className="absolute inset-y-0 -left-1/3 w-1/3 bg-white/40 blur-md"
              animate={{ x: ["0%", "450%"] }} transition={{ duration: 1.8, repeat: Infinity, repeatDelay: 2.2, ease: "easeInOut" }} />
            <span className="relative">{enviando ? "Enviando…" : "Quero o PDF grátis"}</span>
          </motion.button>
          <p role="status" aria-live="polite" className="mt-3 min-h-[1.2em] text-sm text-[#ff8a8e]">{erro}</p>
        </motion.form>
      ) : (
        <motion.div key="pronto" initial={{ opacity: 0, y: 20, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ type: "spring", stiffness: 260, damping: 20 }}
          className="rounded-2xl border-2 border-am bg-card p-6 text-center">
          <motion.div className="mx-auto mb-2 grid h-14 w-14 place-items-center rounded-full bg-am text-3xl font-black text-black"
            initial={{ scale: 0, rotate: -90 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 400, damping: 12, delay: 0.1 }}>
            ✓
          </motion.div>
          <h2 className="mb-2 text-2xl font-black uppercase">Pronto!</h2>
          <p className="text-[#cfcfd6]">Seu checklist está aqui. Baixe, imprima e mande para quem você quer proteger.</p>
          <motion.a href="/checklist-anti-golpe-cainao.pdf" download whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.97 }}
            className="my-3 inline-block rounded-[10px] bg-am px-6 py-3.5 font-black uppercase text-black">
            Baixar o PDF
          </motion.a>
          <p className="text-sm text-mut">Golpista conta com a sua pressa. A gente conta com a sua pausa.</p>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
