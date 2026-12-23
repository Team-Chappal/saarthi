/**
 * Paleta do desenho da marca do produto (SAARTHI).
 *
 * O símbolo e o wordmark vivem em `components/branding/MarcaDoProduto.tsx`
 * (monograma "S" + wordmark) e o favicon em `app/icon.tsx`. Este módulo guarda
 * apenas as cores compartilhadas entre o desenho e os testes de marca.
 */

export const CORES_DA_MARCA = {
  claro: { simbolo: "#e2673b", nome: "#1c1a16", sufixo: "#5d594f" },
  escuro: { simbolo: "#f08a5f", nome: "#f5f4ef", sufixo: "#8e8b7f" },
} as const;
