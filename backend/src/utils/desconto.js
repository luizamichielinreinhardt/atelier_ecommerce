const FAIXAS_DESCONTO = [
  { minimoPecas: 10, percentual: 15 },
  { minimoPecas: 5, percentual: 10 },
  { minimoPecas: 3, percentual: 5 }
];

function calcularPercentualDesconto(totalPecas) {
  const faixa = FAIXAS_DESCONTO.find(f => totalPecas >= f.minimoPecas);
  return faixa ? faixa.percentual : 0;
}

module.exports = { calcularPercentualDesconto, FAIXAS_DESCONTO };
