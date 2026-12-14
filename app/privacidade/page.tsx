import type { Metadata } from "next";

export const metadata: Metadata = { title: "Política de privacidade · Caí Não" };

// Preencher antes de publicar (pedido ao Othuki): quem é o controlador e o e-mail de contato de privacidade.
const CONTROLADOR = process.env.NEXT_PUBLIC_CAINAO_CONTROLADOR ?? "[CONTROLADOR]";
const CONTATO = process.env.NEXT_PUBLIC_CAINAO_CONTATO ?? "[E-MAIL DE CONTATO]";

function S({ t, children }: { t: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="mb-1.5 mt-7 text-lg font-bold text-am">{t}</h2>
      <div className="space-y-2 text-[#d6d6dc]">{children}</div>
    </section>
  );
}

export default function Privacidade() {
  return (
    <main className="relative z-10 mx-auto max-w-[760px] px-5 pb-16 pt-7 leading-relaxed">
      <a href="/">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/img/logo-amarela-transparente.png" alt="Caí Não" className="h-10 w-auto" width={300} height={84} />
      </a>
      <h1 className="mb-1 mt-7 text-3xl font-black uppercase">Política de privacidade</h1>
      <p className="text-sm text-mut">Página do checklist anti-golpe · versão de dezembro de 2026</p>

      <S t="Quem cuida dos seus dados">
        <p>O controlador dos dados é <b>{CONTROLADOR}</b>, responsável pelo canal Caí Não (YouTube e TikTok @cainaobr). Contato para qualquer assunto de privacidade: <b>{CONTATO}</b>.</p>
      </S>
      <S t="Quais dados coletamos">
        <ul className="list-disc space-y-1 pl-5">
          <li><b>E-mail</b> (obrigatório), para enviar o PDF e as novidades do canal.</li>
          <li><b>WhatsApp</b> (opcional), só se você informar.</li>
          <li><b>Registro do consentimento:</b> data e hora, versão do texto aceito e de qual vídeo ou link você veio (parâmetros utm do endereço).</li>
        </ul>
        <p>Não coletamos CPF, dados bancários nem senhas, e nunca vamos pedir isso.</p>
      </S>
      <S t="Para que usamos">
        <p>Para entregar o checklist e mandar, de vez em quando, novos materiais e avisos sobre golpes. A base legal é o seu <b>consentimento</b> (LGPD, art. 7º, I), que você pode retirar quando quiser.</p>
      </S>
      <S t="Com quem compartilhamos">
        <p>Não vendemos nem cedemos seus dados. Eles ficam num banco de dados contratado para isso (Supabase), com acesso restrito ao responsável pelo canal. A página não usa pixel de anúncio nem rastreamento de terceiros. A hospedagem é feita pela Vercel.</p>
      </S>
      <S t="Por quanto tempo guardamos">
        <p>Enquanto você quiser receber nossos materiais. Pediu para sair, apagamos o seu cadastro em até 15 dias, salvo o mínimo que a lei obrigar a guardar.</p>
      </S>
      <S t="Seus direitos">
        <p>Você pode pedir a qualquer momento para ver, corrigir ou apagar seus dados, ou para sair da lista, pelo e-mail <b>{CONTATO}</b>. Também pode reclamar à Autoridade Nacional de Proteção de Dados (ANPD).</p>
      </S>
      <S t="Um aviso importante">
        <p>O Caí Não nunca pede Pix, dados bancários, senha nem código, não oferece recuperação de dinheiro e não puxa conversa no WhatsApp ou no Telegram. Se você deixou seu WhatsApp, só recebe por lá os avisos que pediu aqui, sem nenhum pedido. Se alguém pedir qualquer coisa em nosso nome, é golpe.</p>
      </S>
      <p className="mt-8"><a href="/" className="text-am">← Voltar para o checklist</a></p>
    </main>
  );
}
