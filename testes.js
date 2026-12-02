/* ==========================================================================
   7.2 — VERIFICAÇÕES UNITÁRIAS E DE INTEGRAÇÃO (DADOS FICTÍCIOS)
   Usa uma chave isolada no localStorage para não interferir no uso real.
   ========================================================================== */

const CHAVE_STORAGE_TESTES = "poc_sessoes_cognitivas_testes_isolados";

function executarBateriaTestes() {
  const resultados = [];

  function registrar(codigo, nome, passou, detalhe = "") {
    resultados.push({ codigo, nome, passou, detalhe });
  }

  // ------------------------------------------------------------------------
  // PoC 01 — TESTES UNITÁRIOS
  // ------------------------------------------------------------------------

  // T01 — Dados válidos
  {
    const res = iniciarSessao({
      cuidador: "Cuidadora Clara",
      participantes: ["Sr. Carlos"],
      atividade: "Memória Visual",
      dificuldade: "Fácil"
    });
    const ok = res.ok === true && res.sessao && res.sessao.estado === ESTADOS.EM_ANDAMENTO;
    registrar("T01", "Dados válidos", ok, `Estado obtido: ${res.sessao?.estado}`);
  }

  // T02 — Campo obrigatório ausente
  {
    const semAtividade = iniciarSessao({
      cuidador: "Cuidadora Clara",
      participantes: ["Sr. Carlos"],
      atividade: "",
      dificuldade: "Fácil"
    });
    const semParticipante = iniciarSessao({
      cuidador: "Cuidadora Clara",
      participantes: [],
      atividade: "Memória Visual",
      dificuldade: "Fácil"
    });
    const ok =
      semAtividade.ok === false &&
      semAtividade.mensagem.length > 0 &&
      semParticipante.ok === false &&
      semParticipante.mensagem.length > 0;
    registrar(
      "T02",
      "Campo obrigatório ausente",
      ok,
      `Mensagens retornadas corretamente`
    );
  }

  // T03 — Participante duplicado
  {
    const passo1 = adicionarParticipanteLista([], "Dona Maria");
    const passo2 = adicionarParticipanteLista(passo1.lista, "Dona Maria");
    const validacaoDireta = validarDadosSessao({
      cuidador: "Cuidadora Clara",
      participantes: ["Dona Maria", "dona maria"],
      atividade: "Sequência Lógica",
      dificuldade: "Média"
    });
    const ok = passo2.ok === false && passo2.lista.length === 1 && validacaoDireta.valido === false;
    registrar("T03", "Participante duplicado", ok, passo2.mensagem);
  }

  // T04 — Pausa e retomada
  {
    const inicio = iniciarSessao({
      cuidador: "Cuidador Marcos",
      participantes: ["Sr. José"],
      atividade: "Sequência Lógica",
      dificuldade: "Média"
    });
    const pausada = pausarSessao(inicio.sessao);
    const retomada = retomarSessao(pausada.sessao);
    const ok =
      pausada.ok === true &&
      pausada.sessao.estado === ESTADOS.PAUSADA &&
      retomada.ok === true &&
      retomada.sessao.estado === ESTADOS.EM_ANDAMENTO;
    registrar(
      "T04",
      "Pausa e retomada",
      ok,
      `Estados: ${pausada.sessao.estado} -> ${retomada.sessao.estado}`
    );
  }

  // T05 — Conclusão antecipada (sem término ou sem confirmação)
  {
    const inicio = iniciarSessao({
      cuidador: "Cuidador Marcos",
      participantes: ["Sr. José"],
      atividade: "Associação de Palavras",
      dificuldade: "Difícil"
    });
    const semTermino = concluirSessao(inicio.sessao, {
      exercicioTerminado: false,
      confirmado: true
    });
    const semConfirmacao = concluirSessao(inicio.sessao, {
      exercicioTerminado: true,
      confirmado: false
    });
    const ok = semTermino.ok === false && semConfirmacao.ok === false;
    registrar(
      "T05",
      "Conclusão antecipada",
      ok,
      "Bloqueada sem término e sem confirmação"
    );
  }

  // ------------------------------------------------------------------------
  // PoC 02 — TESTES UNITÁRIOS
  // ------------------------------------------------------------------------

  // T06 — Histórico vazio
  {
    const lista = consultarHistorico([]);
    const ok = Array.isArray(lista) && lista.length === 0;
    registrar("T06", "Histórico vazio", ok, `Tamanho retornado: ${lista.length}`);
  }

  // T07 — Registro duplicado
  {
    const sessaoFicticia = {
      id: "SES-FIXO-001",
      data: "29/11/2026 10:00:00",
      cuidador: "Cuidadora Ana",
      participantes: ["Dona Lúcia"],
      atividade: "Memória Visual",
      dificuldade: "Fácil",
      estado: ESTADOS.CONCLUIDA,
      resultadoConclusao: "Atividade concluída"
    };
    const primeira = registrarSessaoNoHistorico([], sessaoFicticia);
    const segunda = registrarSessaoNoHistorico(primeira.historico, sessaoFicticia);
    const ok =
      primeira.ok === true &&
      segunda.ok === false &&
      segunda.historico.length === 1;
    registrar("T07", "Registro duplicado", ok, segunda.mensagem);
  }

  // T08 — Consulta por participante
  {
    const historicoFicticio = [
      {
        id: "SES-01",
        participantes: ["Dona Maria"],
        estado: ESTADOS.CONCLUIDA
      },
      {
        id: "SES-02",
        participantes: ["Sr. Pedro"],
        estado: ESTADOS.CONCLUIDA
      }
    ];
    const resultadoMaria = consultarHistorico(historicoFicticio, "Dona Maria");
    const ok =
      resultadoMaria.length === 1 &&
      resultadoMaria[0].id === "SES-01";
    registrar(
      "T08",
      "Consulta por participante",
      ok,
      `Registros retornados para Dona Maria: ${resultadoMaria.length}`
    );
  }

  // ------------------------------------------------------------------------
  // VERIFICAÇÕES DE INTEGRAÇÃO
  // ------------------------------------------------------------------------

  // I01 — Persistência local (simulação de gravação e leitura no localStorage)
  {
    localStorage.removeItem(CHAVE_STORAGE_TESTES);

    const inicio = iniciarSessao({
      id: "SES-INT-01",
      cuidador: "Cuidador Lucas",
      participantes: ["Dona Beatriz"],
      atividade: "Sequência Lógica",
      dificuldade: "Fácil"
    });
    const concluida = concluirSessao(inicio.sessao, {
      exercicioTerminado: true,
      confirmado: true
    });
    const reg = registrarSessaoNoHistorico([], concluida.sessao);
    salvarHistoricoLocal(reg.historico, CHAVE_STORAGE_TESTES);

    // Simula recuperação após atualizar a página
    const recuperado = carregarHistoricoLocal(CHAVE_STORAGE_TESTES);
    const ok =
      recuperado.length === 1 &&
      recuperado[0].id === "SES-INT-01" &&
      recuperado[0].estado === ESTADOS.CONCLUIDA &&
      recuperado[0].cuidador === "Cuidador Lucas";

    localStorage.removeItem(CHAVE_STORAGE_TESTES);
    registrar(
      "I01",
      "Persistência local (localStorage)",
      ok,
      `Recuperado ID=${recuperado[0]?.id}, Estado=${recuperado[0]?.estado}`
    );
  }

  // I02 — Sessão cancelada (sem resultado de conclusão)
  {
    const inicio = iniciarSessao({
      id: "SES-INT-02",
      cuidador: "Cuidador Lucas",
      participantes: ["Sr. Antônio"],
      atividade: "Sequência Lógica",
      dificuldade: "Média"
    });
    const cancelada = cancelarSessao(inicio.sessao);
    const reg = registrarSessaoNoHistorico([], cancelada.sessao);
    const consulta = consultarHistorico(reg.historico, "Sr. Antônio");

    const ok =
      consulta.length === 1 &&
      consulta[0].estado === ESTADOS.CANCELADA &&
      consulta[0].resultadoConclusao === null;

    registrar(
      "I02",
      "Sessão cancelada",
      ok,
      `Estado=${consulta[0]?.estado}, ResultadoConclusao=${consulta[0]?.resultadoConclusao}`
    );
  }

  // ------------------------------------------------------------------------
    // TESTES DE REGRESSÃO (correções de 02/12/2026)
    // ------------------------------------------------------------------------

    // R01 — Máximo de dois participantes (RF03 / RN01)
    {
        let lista = adicionarParticipanteLista([], "Dona Ana").lista;
        lista = adicionarParticipanteLista(lista, "Sr. Beto").lista;
        const terceiro = adicionarParticipanteLista(lista, "Dona Cida");
        const dadosTres = {
            cuidador: "Cuidadora Clara",
            participantes: ["Dona Ana", "Sr. Beto", "Dona Cida"],
            atividade: "Memória Visual",
            dificuldade: "Fácil"
        };
        const validacaoTres = validarDadosSessao(dadosTres);
        const inicioTres = iniciarSessao(dadosTres);
        const inicioDois = iniciarSessao({ ...dadosTres, participantes: ["Dona Ana", "Sr. Beto"] });
        const ok =
            terceiro.ok === false && terceiro.lista.length === 2 &&
            validacaoTres.valido === false && inicioTres.ok === false &&
            inicioDois.ok === true;
        registrar("R01", "Máximo de dois participantes", ok, "Terceiro participante rejeitado; dupla aceita");
    }

    // R02 — Falha de gravação no localStorage (sem sucesso falso e sem duplicidade)
    {
        const setItemOriginal = Storage.prototype.setItem;
        const estadoAnterior = { historico: estadoUI.historico, sessaoAtiva: estadoUI.sessaoAtiva };
        let salvouComFalha = null;
        let ok = false;
        let detalhe = "";
        try {
            const inicio = iniciarSessao({
                id: "SES-REG-02",
                cuidador: "Cuidador Lucas",
                participantes: ["Sr. Falha"],
                atividade: "Sequência Lógica",
                dificuldade: "Fácil"
            });
            const concluida = concluirSessao(inicio.sessao, { exercicioTerminado: true, confirmado: true });
            estadoUI.historico = [];
            estadoUI.sessaoAtiva = inicio.sessao;

            Storage.prototype.setItem = function () {
                throw new DOMException("Quota simulada", "QuotaExceededError");
            };
            salvouComFalha = salvarHistoricoLocal([], CHAVE_STORAGE_TESTES);
            encaminharParaHistorico(concluida.sessao, "Sessão concluída e encaminhada ao histórico.");

            const caixa = document.getElementById("mensagem-validacao");
            const mensagemErro = caixa.classList.contains("alerta-erro") && /falha/i.test(caixa.textContent);
            const historicoIntacto = estadoUI.historico.length === 0;
            const sessaoMantida = estadoUI.sessaoAtiva === inicio.sessao;
            const novaTentativa = registrarSessaoNoHistorico(estadoUI.historico, concluida.sessao);

            ok = salvouComFalha === false && mensagemErro && historicoIntacto &&
                sessaoMantida && novaTentativa.ok === true;
            detalhe = `Retorno=${salvouComFalha}, erro exibido=${mensagemErro}, nova tentativa sem duplicar=${novaTentativa.ok}`;
        } finally {
            Storage.prototype.setItem = setItemOriginal;
            estadoUI.historico = estadoAnterior.historico;
            estadoUI.sessaoAtiva = estadoAnterior.sessaoAtiva;
            localStorage.removeItem(CHAVE_STORAGE_TESTES);
            limparMensagem();
            renderizarHistorico();
            atualizarPainelSessao();
        }
        registrar("R02", "Falha de gravação tratada", ok, detalhe);
    }

    // R03 — Nomes não são interpretados como HTML
    {
        const bruto = '<i id="inj-regressao">x</i>';
        const escapado = escaparHtml(bruto);
        const box = document.getElementById("detalhes-sessao");
        const conteudo = document.getElementById("conteudo-detalhes");
        const htmlAnterior = conteudo.innerHTML;
        const boxOcultoAntes = box.classList.contains("oculto");
        mostrarDetalhesSessao({
            id: "SES-REG-03", data: "d", cuidador: bruto, participantes: [bruto],
            atividade: "a", dificuldade: "f", estado: "Cancelada", resultadoConclusao: null
        });
        const injetou = document.getElementById("inj-regressao") !== null;
        const textoLiteral = conteudo.textContent.includes(bruto);
        conteudo.innerHTML = htmlAnterior;
        if (boxOcultoAntes) box.classList.add("oculto");
        const ok = !escapado.includes("<") && !injetou && textoLiteral;
        registrar("R03", "Escape de HTML em nomes", ok, `Elemento injetado=${injetou}, texto literal exibido=${textoLiteral}`);
    }

    // R04 — Confirmação antes de cancelar
    {
        const sessaoAnterior = estadoUI.sessaoAtiva;
        const tamanhoHistorico = estadoUI.historico.length;
        const caixa = document.getElementById("caixa-confirmar-cancelamento");
        let ok = false;
        let detalhe = "";
        try {
            estadoUI.sessaoAtiva = iniciarSessao({
                cuidador: "Cuidador Marcos",
                participantes: ["Sr. José"],
                atividade: "Sequência Lógica",
                dificuldade: "Média"
            }).sessao;
            atualizarPainelSessao();
            document.getElementById("btn-cancelar").click();
            const pediuConfirmacao = !caixa.classList.contains("oculto");
            const semEfeito = estadoUI.sessaoAtiva !== null && estadoUI.historico.length === tamanhoHistorico;
            document.getElementById("btn-voltar-cancelamento").click();
            const voltou = caixa.classList.contains("oculto") && estadoUI.sessaoAtiva !== null &&
                estadoUI.historico.length === tamanhoHistorico;
            ok = pediuConfirmacao && semEfeito && voltou;
            detalhe = `Confirmação exibida=${pediuConfirmacao}, sessão preservada ao voltar=${voltou}`;
        } finally {
            estadoUI.sessaoAtiva = sessaoAnterior;
            caixa.classList.add("oculto");
            atualizarPainelSessao();
        }
        registrar("R04", "Confirmação de cancelamento", ok, detalhe);
    }

    // Exibe no console e na interface
  console.table(resultados);
  exibirResultadosNaTela(resultados);
  return resultados;
}

function exibirResultadosNaTela(resultados) {
  const saida = document.getElementById("saida-testes");
  if (!saida) return;

  const total = resultados.length;
  const aprovados = resultados.filter((r) => r.passou).length;

  const linhas = resultados.map((r) => {
    const status = r.passou
      ? `<span class="teste-ok">[PASSOU]</span>`
      : `<span class="teste-falha">[FALHOU]</span>`;
    return `${status} ${r.codigo} — ${r.nome} | ${r.detalhe}`;
  });

  saida.innerHTML =
    `Resumo: ${aprovados}/${total} verificações aprovadas.\n\n` + linhas.join("\n");
}

document.addEventListener("DOMContentLoaded", () => {
  const btnTestes = document.getElementById("btn-executar-testes");
  if (btnTestes) {
    btnTestes.addEventListener("click", executarBateriaTestes);
  }
});
