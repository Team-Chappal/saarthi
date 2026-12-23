/**
 * SAARTHI — catálogo das ferramentas da camada Índia (GSTIN, HSN, GST, UPI,
 * COD/RTO, aprovações e resumo diário do dono).
 */
import { declararTools } from "./tipos";

export const TOOLS_INDIA = declararTools([
  {
    name: "india_validate_gstin",
    category: "read",
    rotulo: "Validar GSTIN do cliente",
    explicacao:
      "Confere se o número de GSTIN do cliente ou fornecedor é válido, mostrando o estado e o PAN embutido, para evitar cadastro ou nota fiscal errada.",
    oQueToca: "Cadastro fiscal do cliente",
    risco: "seguro",
    pacotes: ["organizar"],
  },
  {
    name: "india_validate_hsn",
    category: "read",
    rotulo: "Validar código HSN do produto",
    explicacao:
      "Confere o código HSN ou SAC do produto e devolve uma sugestão de alíquota de GST, para a nota fiscal sair com o código certo.",
    oQueToca: "Catálogo de produtos",
    risco: "seguro",
    pacotes: ["organizar"],
  },
  {
    name: "india_calculate_gst",
    category: "read",
    rotulo: "Calcular GST de um valor",
    explicacao:
      "Calcula o imposto GST de um valor em centavos, separando CGST e SGST ou IGST conforme o estado do cliente, sem o assistente fazer conta de cabeça.",
    oQueToca: "Valores e impostos do pedido",
    risco: "seguro",
    pacotes: ["organizar"],
  },
  {
    name: "india_build_upi_link",
    category: "read",
    rotulo: "Gerar link de pagamento UPI",
    explicacao:
      "Monta o link de pagamento UPI com o valor e a referência do pedido para enviar ao cliente no WhatsApp e receber o pagamento na hora.",
    oQueToca: "Cobrança do pedido",
    risco: "seguro",
    pacotes: ["organizar"],
  },
  {
    name: "india_match_upi_payment",
    category: "read",
    rotulo: "Conciliar pagamento UPI",
    explicacao:
      "Tenta casar um pagamento UPI recebido com um pedido em aberto; quando há mais de um pedido possível, avisa que o dono precisa confirmar em vez de adivinhar.",
    oQueToca: "Pagamentos recebidos",
    risco: "seguro",
    pacotes: ["organizar"],
  },
  {
    name: "india_assess_cod_risk",
    category: "read",
    rotulo: "Medir risco de devolução do COD",
    explicacao:
      "Dá uma nota de risco de o pedido COD voltar e sugere a próxima ação (confirmar, lembrar, despachar ou chamar o dono), ajudando a reduzir devoluções.",
    oQueToca: "Entregas e devoluções",
    risco: "seguro",
    pacotes: ["organizar"],
  },
  {
    name: "india_next_cod_action",
    category: "read",
    rotulo: "Próximo passo do pedido COD",
    explicacao:
      "Diz qual é a próxima ação certa para um pedido COD: pedir confirmação, mandar lembrete, segurar o envio, despachar ou tratar uma entrega falha.",
    oQueToca: "Entregas e devoluções",
    risco: "seguro",
    pacotes: ["organizar"],
  },
  {
    name: "india_evaluate_approval",
    category: "read",
    rotulo: "Ver se precisa de aprovação do dono",
    explicacao:
      "Confere se um desconto, estorno, cancelamento ou pagamento sem par precisa da autorização do dono antes de o assistente seguir com a ação.",
    oQueToca: "Aprovações do dono",
    risco: "seguro",
    pacotes: ["organizar"],
  },
  {
    name: "india_build_owner_brief",
    category: "read",
    rotulo: "Montar o resumo diário do dono",
    explicacao:
      "Junta os pedidos do dia, o dinheiro recebido, o que está pendente, os riscos de devolução e as aprovações em um resumo pronto para enviar ao dono.",
    oQueToca: "Resumo diário do negócio",
    risco: "seguro",
    pacotes: ["organizar"],
  },
  {
    name: "india_parse_order_message",
    category: "read",
    rotulo: "Entender o pedido na conversa",
    explicacao:
      "Lê a mensagem ou o áudio em Hinglish, hindi ou inglês e separa os itens, quantidades, CEP e preferência de pagamento, para o pedido nascer certo.",
    oQueToca: "Pedidos recebidos no WhatsApp",
    risco: "seguro",
    pacotes: ["organizar"],
  },
  {
    name: "india_build_gst_invoice",
    category: "read",
    rotulo: "Montar a nota fiscal com GST",
    explicacao:
      "Confere o GSTIN e o HSN e monta a nota fiscal com a conta de GST separada por item (CGST, SGST ou IGST) e o total certo, sem o assistente calcular imposto sozinho.",
    oQueToca: "Notas fiscais dos pedidos",
    risco: "seguro",
    pacotes: ["organizar"],
  },
]);
