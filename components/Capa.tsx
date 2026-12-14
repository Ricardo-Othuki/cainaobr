"use client";
import { motion, useMotionValue, useSpring, useTransform, useReducedMotion } from "framer-motion";

/** Capa do PDF na proporção original (A4: 800 x 1132): largura fluida, altura automática, nunca esticada.
 *  Inclina em 3D seguindo o ponteiro e flutua de leve. */
export default function Capa() {
  const reduz = useReducedMotion();
  const mx = useMotionValue(0), my = useMotionValue(0);
  const rx = useSpring(useTransform(my, [-0.5, 0.5], [8, -8]), { stiffness: 160, damping: 18 });
  const ry = useSpring(useTransform(mx, [-0.5, 0.5], [-10, 10]), { stiffness: 160, damping: 18 });

  function move(e: React.PointerEvent<HTMLDivElement>) {
    if (reduz) return;
    const r = e.currentTarget.getBoundingClientRect();
    mx.set((e.clientX - r.left) / r.width - 0.5);
    my.set((e.clientY - r.top) / r.height - 0.5);
  }
  function sai() { mx.set(0); my.set(0); }

  return (
    <motion.div className="[perspective:1200px]" onPointerMove={move} onPointerLeave={sai}
      initial={reduz ? false : { opacity: 0, y: 40, rotate: 6 }} animate={{ opacity: 1, y: 0, rotate: 2 }}
      transition={{ duration: 0.8, delay: 0.25, ease: [0.22, 1, 0.36, 1] }}>
      <motion.div style={{ rotateX: rx, rotateY: ry }} animate={reduz ? undefined : { y: [0, -10, 0] }}
        transition={{ y: { duration: 5, repeat: Infinity, ease: "easeInOut" } }} className="relative">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/img/capa-pdf.jpg" alt="Capa do PDF Checklist anti-golpe da família" width={800} height={1132}
          className="block h-auto w-full rounded-md object-contain shadow-[0_30px_70px_rgba(0,0,0,.6),0_0_0_1px_#2a2a34]" />
        <motion.span className="absolute -right-3 -top-3 rotate-[8deg] bg-vm px-3 py-1 text-lg font-black uppercase text-white shadow-lg sm:text-xl"
          initial={reduz ? false : { scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 380, damping: 12, delay: 0.9 }}>
          Grátis
        </motion.span>
      </motion.div>
    </motion.div>
  );
}
