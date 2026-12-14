import Formulario from "@/components/Formulario";
import Capa from "@/components/Capa";
import { Entra, Lista } from "@/components/Anim";

const BENEFICIOS = [
  "As 5 regras de ouro que cabem num print",
  "O checklist para fazer junto com a família, uma vez",
  "Os 6 golpes que mais pegam e a frase que entrega cada um",
  "As 7 ações das primeiras 2 horas se alguém cair",
];

export default function Pagina() {
  return (
    <main className="relative z-10 mx-auto max-w-[1040px] px-5 pb-16 pt-7">
      <Entra as="header" className="flex items-center justify-between gap-4">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/img/logo-amarela-transparente.png" alt="Caí Não" className="h-9 w-auto sm:h-[42px]" width={300} height={84} />
        <a href="https://www.youtube.com/@cainaobr" rel="noopener" className="text-sm text-mut transition-colors hover:text-am">
          youtube.com/@cainaobr
        </a>
      </Entra>

      <div className="mt-8 grid items-center gap-8 lg:mt-10 lg:grid-cols-[1.1fr_.9fr] lg:gap-10">
        <div className="order-2 lg:order-1">
          <Entra atraso={0.1}>
            <h1 className="mb-3.5 text-[clamp(2.1rem,6vw,3.3rem)] font-black uppercase leading-[1.02] tracking-tight [font-stretch:80%]">
              Checklist <span className="whitespace-nowrap text-am">anti-golpe</span> da família
            </h1>
          </Entra>
          <Entra atraso={0.2}>
            <p className="mb-5 text-lg text-[#d6d6dc]">
              Um PDF gratuito para imprimir, colar na geladeira e mandar no grupo da família. É o mesmo que a Bia citou no vídeo.
            </p>
          </Entra>
          <Lista itens={BENEFICIOS} atraso={0.3} />
          <Entra atraso={0.55}>
            <Formulario />
          </Entra>
        </div>
        <div className="order-1 mx-auto w-full max-w-[200px] sm:max-w-[300px] lg:order-2 lg:max-w-none lg:pr-3">
          <Capa />
        </div>
      </div>

      <Entra atraso={0.7} as="footer" className="mt-11 border-t border-linha pt-4 text-sm text-mut">
        <b className="text-br">O Caí Não nunca pede Pix, dados bancários ou senha</b>, não oferece recuperação de dinheiro e não puxa conversa no WhatsApp ou no Telegram: só manda os avisos
        que você pediu aqui, e nunca pede nada em troca. Conteúdo informativo, que não substitui orientação jurídica. ·{" "}
        <a href="/privacidade" className="underline decoration-linha underline-offset-4 hover:text-am">Política de privacidade</a>
      </Entra>
    </main>
  );
}
