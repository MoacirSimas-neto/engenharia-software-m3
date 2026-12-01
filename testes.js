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
