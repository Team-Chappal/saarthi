import { ImageResponse } from "next/og";

import { letraDoIcone } from "@/lib/branding/icone";
import { marcaDaSaida, NEUTROS_DE_SAIDA } from "@/lib/branding/saida";

/**
 * SAARTHI fork — favicon gerado em runtime: ladrilho com a inicial da marca
 * (S para o padrão SAARTHI, ou a inicial da marca configurada pelo operador).
 */

export const dynamic = "force-dynamic";

export const size = { width: 64, height: 64 };
export const contentType = "image/png";

export default async function Icon() {
  const marca = await marcaDaSaida(null);
  const letra = letraDoIcone(marca.nome) ?? "S";
  const corDeFundo = marca.accent ?? NEUTROS_DE_SAIDA.fundo;
  const corDaLetra = marca.accentFg ?? "#fff9ed";

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: corDeFundo,
          color: corDaLetra,
          fontSize: Math.round(size.height * 0.62),
          fontWeight: 800,
          borderRadius: 0,
        }}
      >
        {letra}
      </div>
    ),
    { ...size, headers: CACHE },
  );
}

const CACHE = { "cache-control": "public, max-age=60, stale-while-revalidate=600" };
