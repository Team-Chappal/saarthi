import { cn } from "@/lib/utils";

/**
 * SAARTHI fork — marca padrão do produto redesenhada como wordmark tipográfico
 * (sem os caminhos vetoriais do produto original). Mantém a mesma API pública
 * usada por Sidebar, fachada pública, onboarding e AdminSidebar.
 */

type Props = {
  readonly nome: string;
  readonly className?: string;
  /** `true` quando o texto ao lado já nomeia a marca — evita ler duas vezes. */
  readonly decorativo?: boolean;
};

const SIMBOLO_CLARO_ESCURO = "fill-[#e2673b] dark:fill-[#f08a5f]";
const NOME_CLARO_ESCURO = "fill-[#1c1a16] dark:fill-[#f5f4ef]";
const SUFIXO_CLARO_ESCURO = "fill-[#5d594f] dark:fill-[#8e8b7f]";

export const CLASSES_DE_COR = {
  simbolo: SIMBOLO_CLARO_ESCURO,
  nome: NOME_CLARO_ESCURO,
  sufixo: SUFIXO_CLARO_ESCURO,
} as const;

function acessibilidade(nome: string, decorativo: boolean) {
  return decorativo
    ? ({ "aria-hidden": true } as const)
    : ({ role: "img", "aria-label": nome } as const);
}

/** O símbolo sozinho — monograma "S" para a barra recolhida, avatar e cantos apertados. */
export function SimboloDoProduto({ nome, className, decorativo = false }: Props) {
  return (
    <svg
      viewBox="0 0 216 216"
      className={cn("shrink-0", className)}
      {...acessibilidade(nome, decorativo)}
    >
      <rect data-marca-parte="simbolo" className={SIMBOLO_CLARO_ESCURO} x="8" y="8" width="200" height="200" rx="52" />
      <text
        x="108"
        y="158"
        textAnchor="middle"
        fontSize="136"
        fontWeight="800"
        fontFamily="ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif"
        fill="#fff9ed"
      >
        S
      </text>
    </svg>
  );
}

/** Símbolo + nome — wordmark SAARTHI para a barra aberta e a fachada de entrada. */
export function LogotipoDoProduto({ nome, className, decorativo = false }: Props) {
  return (
    <svg
      viewBox="0 0 660 180"
      className={cn("shrink-0", className)}
      {...acessibilidade(nome, decorativo)}
    >
      <rect data-marca-parte="simbolo" className={SIMBOLO_CLARO_ESCURO} x="6" y="10" width="160" height="160" rx="42" />
      <text
        x="86"
        y="128"
        textAnchor="middle"
        fontSize="108"
        fontWeight="800"
        fontFamily="ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif"
        fill="#fff9ed"
      >
        S
      </text>
      <text
        data-marca-parte="nome"
        className={NOME_CLARO_ESCURO}
        x="196"
        y="124"
        fontSize="112"
        fontWeight="800"
        letterSpacing="4"
        fontFamily="ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif"
      >
        {nome}
      </text>
    </svg>
  );
}
