"use client";
import { motion, useReducedMotion } from "framer-motion";

type Tag = "div" | "header" | "footer" | "section";

/** Entrada suave (sobe + aparece). Respeita "reduzir movimento" do sistema. */
export function Entra({ children, atraso = 0, className, as = "div" }: { children: React.ReactNode; atraso?: number; className?: string; as?: Tag }) {
  const reduz = useReducedMotion();
  const M = motion[as];
  return (
    <M className={className} initial={reduz ? false : { opacity: 0, y: 22 }} animate={{ opacity: 1, y: 0 }}
       transition={{ duration: 0.55, delay: atraso, ease: [0.22, 1, 0.36, 1] }}>
      {children}
    </M>
  );
}

/** Lista de benefícios: cada item entra em sequência, com o selo amarelo dando um "pop". */
export function Lista({ itens, atraso = 0 }: { itens: string[]; atraso?: number }) {
  const reduz = useReducedMotion();
  return (
    <ul className="mb-6 space-y-1">
      {itens.map((t, k) => (
        <motion.li key={t} className="relative py-1.5 pl-9"
          initial={reduz ? false : { opacity: 0, x: -18 }} animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.45, delay: atraso + k * 0.08, ease: "easeOut" }}>
          <motion.span aria-hidden className="absolute left-0 top-1.5 grid h-6 w-6 place-items-center rounded-md bg-am text-sm font-black text-black"
            initial={reduz ? false : { scale: 0, rotate: -25 }} animate={{ scale: 1, rotate: 0 }}
            transition={{ type: "spring", stiffness: 420, damping: 14, delay: atraso + 0.15 + k * 0.08 }}>
            ✓
          </motion.span>
          {t}
        </motion.li>
      ))}
    </ul>
  );
}
