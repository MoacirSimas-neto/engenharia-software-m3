/* ==========================================================================
   CONSTANTES E CONFIGURAÇÕES
   ========================================================================== */

const CHAVE_STORAGE_PADRAO = "poc_sessoes_cognitivas_historico_v1";
const LIMITE_PARTICIPANTES = 2; // RF03 / RN01: um ou dois idosos por sessão

const ESTADOS = Object.freeze({
    EM_ANDAMENTO: "Em andamento",
    PAUSADA: "Pausada",
    CONCLUIDA: "Concluída",
    CANCELADA: "Cancelada"
});

/* ==========================================================================
   CAMADA DE REGRAS DE NEGÓCIO (INDEPENDENTE DA INTERFACE — TESTÁVEL)
   ========================================================================== */

function gerarIdSessao() {
    return `SES-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
}

function escaparHtml(valor) {
  return String(valor === null || valor === undefined ? "" : valor)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function normalizarTexto(texto) {
    return String(texto || "").trim().toLowerCase();
}

function adicionarParticipanteLista(listaAtual, novoParticipante) {
    const nomeLimpo = String(novoParticipante || "").trim();

    if (!nomeLimpo) {
        return {
            ok: false,
            mensagem: "Informe o nome do participante antes de adicionar.",
            lista: [...listaAtual]
        };
    }

    if (listaAtual.length >= LIMITE_PARTICIPANTES) {
    return {
      ok: false,
      mensagem: "Cada sessão aceita no máximo dois participantes.",
      lista: [...listaAtual]
    };
  }

  const jaExiste = listaAtual.some(
        (p) => normalizarTexto(p) === normalizarTexto(nomeLimpo)
    );

    if (jaExiste) {
        return {
            ok: false,
            mensagem: `O participante "${nomeLimpo}" já foi selecionado.`,
            lista: [...listaAtual]
        };
    }

    return {
        ok: true,
        mensagem: "",
        lista: [...listaAtual, nomeLimpo]
    };
}

function validarDadosSessao({ cuidador, participantes, atividade, dificuldade }) {
    const erros = [];

    if (!String(cuidador || "").trim()) {
        erros.push("Informe o nome do cuidador.");
    }

    if (!Array.isArray(participantes) || participantes.length === 0) {
        erros.push("Selecione ao menos um participante.");
    } else {
    if (participantes.length > LIMITE_PARTICIPANTES) {
      erros.push("Selecione no máximo dois participantes.");
    }
    const vistos = new Set();
        for (const p of participantes) {
            const norm = normalizarTexto(p);
            if (!norm) {
                erros.push("Há um participante com nome vazio.");
                break;
            }
            if (vistos.has(norm)) {
                erros.push(`Participante duplicado detectado: "${p}".`);
                break;
            }
            vistos.add(norm);
        }
    }

    if (!String(atividade || "").trim()) {
        erros.push("Selecione uma atividade.");
    }

    if (!String(dificuldade || "").trim()) {
        erros.push("Selecione um nível de dificuldade.");
    }

    return {
        valido: erros.length === 0,
        erros
    };
}

function iniciarSessao(dadosEntrada, sessaoAtual = null) {
    if (
        sessaoAtual &&
        (sessaoAtual.estado === ESTADOS.EM_ANDAMENTO || sessaoAtual.estado === ESTADOS.PAUSADA)
    ) {
        return {
            ok: false,
            mensagem: "Já existe uma sessão ativa. Conclua ou cancele antes de iniciar outra.",
            sessao: sessaoAtual
        };
    }

    const validacao = validarDadosSessao(dadosEntrada);
    if (!validacao.valido) {
        return {
            ok: false,
            mensagem: validacao.erros.join(" "),
            sessao: null
        };
    }

    const novaSessao = {
        id: dadosEntrada.id || gerarIdSessao(),
        data: dadosEntrada.data || new Date().toLocaleString("pt-BR"),
        cuidador: dadosEntrada.cuidador.trim(),
        participantes: dadosEntrada.participantes.map((p) => p.trim()),
        atividade: dadosEntrada.atividade.trim(),
        dificuldade: dadosEntrada.dificuldade.trim(),
        estado: ESTADOS.EM_ANDAMENTO,
        resultadoConclusao: null
    };

    return {
        ok: true,
        mensagem: "Sessão iniciada com sucesso.",
        sessao: novaSessao
    };
}

function pausarSessao(sessao) {
    if (!sessao || sessao.estado !== ESTADOS.EM_ANDAMENTO) {
        return {
            ok: false,
            mensagem: "Só é possível pausar uma sessão que esteja em andamento.",
            sessao
        };
    }

    return {
        ok: true,
        mensagem: "Sessão pausada.",
        sessao: { ...sessao, estado: ESTADOS.PAUSADA }
    };
}

function retomarSessao(sessao) {
    if (!sessao || sessao.estado !== ESTADOS.PAUSADA) {
        return {
            ok: false,
            mensagem: "Só é possível retomar uma sessão que esteja pausada.",
            sessao
        };
    }

    return {
        ok: true,
        mensagem: "Sessão retomada.",
        sessao: { ...sessao, estado: ESTADOS.EM_ANDAMENTO }
    };
}

function concluirSessao(
    sessao,
    { exercicioTerminado = false, confirmado = false, resumoResultado = null } = {}
) {
    if (!sessao || sessao.estado !== ESTADOS.EM_ANDAMENTO) {
        return {
            ok: false,
            mensagem: "Só é possível concluir uma sessão que esteja em andamento.",
            sessao
        };
    }

    if (!exercicioTerminado) {
        return {
            ok: false,
            mensagem: "Conclusão impedida: o exercício ainda não foi marcado como terminado.",
            sessao
        };
    }

    if (!confirmado) {
        return {
            ok: false,
            mensagem: "Conclusão impedida: é necessário confirmar a conclusão da sessão.",
            sessao
        };
    }

    return {
        ok: true,
        mensagem: "Sessão concluída e encaminhada ao histórico.",
        sessao: {
            ...sessao,
            estado: ESTADOS.CONCLUIDA,
            resultadoConclusao: resumoResultado || "Atividade concluída (término simulado confirmado)"
        }
    };
}

function cancelarSessao(sessao) {
    if (
        !sessao ||
        (sessao.estado !== ESTADOS.EM_ANDAMENTO && sessao.estado !== ESTADOS.PAUSADA)
    ) {
        return {
            ok: false,
            mensagem: "Só é possível cancelar uma sessão em andamento ou pausada.",
            sessao
        };
    }

    return {
        ok: true,
        mensagem: "Sessão cancelada e encaminhada ao histórico.",
        sessao: {
            ...sessao,
            estado: ESTADOS.CANCELADA,
            resultadoConclusao: null
        }
    };
}

/* ==========================================================================
   PoC 02 — REGISTRO, CONSULTA E PERSISTÊNCIA DO HISTÓRICO (localStorage)
   ========================================================================== */

function carregarHistoricoLocal(chaveStorage = CHAVE_STORAGE_PADRAO) {
    try {
        const bruto = localStorage.getItem(chaveStorage);
        if (!bruto) return [];
        const dados = JSON.parse(bruto);
        return Array.isArray(dados) ? dados : [];
    } catch (erro) {
        console.error("Erro ao ler localStorage:", erro);
        return [];
    }
}

function salvarHistoricoLocal(historico, chaveStorage = CHAVE_STORAGE_PADRAO) {
    try {
    localStorage.setItem(chaveStorage, JSON.stringify(historico));
    return true;
  } catch (erro) {
    console.error("Erro ao gravar no localStorage:", erro);
    return false;
  }
}

function registrarSessaoNoHistorico(historicoAtual, sessao) {
    if (!sessao || !sessao.id) {
        return {
            ok: false,
            mensagem: "Sessão inválida para registro no histórico.",
            historico: [...historicoAtual]
        };
    }

    if (sessao.estado !== ESTADOS.CONCLUIDA && sessao.estado !== ESTADOS.CANCELADA) {
        return {
            ok: false,
            mensagem: "Apenas sessões concluídas ou canceladas podem ser registradas no histórico.",
            historico: [...historicoAtual]
        };
    }

    const jaRegistrada = historicoAtual.some((item) => item.id === sessao.id);
    if (jaRegistrada) {
        return {
            ok: false,
            mensagem: `Registro duplicado rejeitado: sessão ${sessao.id} já existe no histórico.`,
            historico: [...historicoAtual]
        };
    }

    const novoHistorico = [sessao, ...historicoAtual];
    return {
        ok: true,
        mensagem: "Sessão registrada no histórico com sucesso.",
        historico: novoHistorico
    };
}

function consultarHistorico(historico, filtroParticipante = "") {
    if (!Array.isArray(historico) || historico.length === 0) {
        return [];
    }

    const termo = normalizarTexto(filtroParticipante);
    if (!termo) {
        return [...historico];
    }

    return historico.filter((sessao) =>
        Array.isArray(sessao.participantes) &&
        sessao.participantes.some((p) => normalizarTexto(p).includes(termo))
    );
}

/* ==========================================================================
   CAMADA DE INTERFACE (DOM) E MODAL EM TELA CHEIA
   ========================================================================== */

const estadoUI = {
    participantesSelecionados: [],
    sessaoAtiva: null,
    historico: [],
    filtroAtual: "",
    resumoResultadoJogo: null
};

function inicializarInterface() {
    estadoUI.historico = carregarHistoricoLocal();

    // Elementos do formulário e painel
    const inputCuidador = document.getElementById("cuidador");
    const inputParticipante = document.getElementById("participante-input");
    const btnAddParticipante = document.getElementById("btn-adicionar-participante");
    const selectAtividade = document.getElementById("atividade");
    const selectDificuldade = document.getElementById("dificuldade");

    const btnIniciar = document.getElementById("btn-iniciar");
    const btnPausar = document.getElementById("btn-pausar");
    const btnRetomar = document.getElementById("btn-retomar");
    const btnConcluir = document.getElementById("btn-concluir");
    const btnCancelar = document.getElementById("btn-cancelar");

    const chkTerminado = document.getElementById("chk-exercicio-terminado");
    const chkConfirmado = document.getElementById("chk-confirmar-conclusao");
    const areaJogo = document.getElementById("area-jogo");

    // Elementos da janela do jogo em tela cheia
    const modalJogo = document.getElementById("modal-jogo");
    const modalTitulo = document.getElementById("modal-jogo-titulo");
    const modalInfo = document.getElementById("modal-jogo-info");
    const modalConclusao = document.getElementById("modal-jogo-conclusao");
    const modalResumo = document.getElementById("modal-jogo-resumo");

    const btnAbrirTelaJogo = document.getElementById("btn-abrir-tela-jogo");
    const btnModalPausar = document.getElementById("btn-modal-pausar");
    const btnModalRetomar = document.getElementById("btn-modal-retomar");
    const btnModalFullscreen = document.getElementById("btn-modal-fullscreen");
    const btnModalFechar = document.getElementById("btn-modal-fechar");
    const btnModalIrConcluir = document.getElementById("btn-modal-ir-concluir");

    // Elementos do histórico
    const inputFiltro = document.getElementById("filtro-participante");
    const btnFiltrar = document.getElementById("btn-filtrar");
    const btnLimparFiltro = document.getElementById("btn-limpar-filtro");
    const btnFecharDetalhes = document.getElementById("btn-fechar-detalhes");

    function abrirModalJogo() {
        if (!modalJogo) return;
        modalJogo.classList.remove("oculto");
    }

    function fecharModalJogo() {
        if (!modalJogo) return;
        modalJogo.classList.add("oculto");
        if (document.fullscreenElement) {
            document.exitFullscreen().catch(() => { });
        }
    }

    function sincronizarBotoesModal() {
        const s = estadoUI.sessaoAtiva;
        if (!btnModalPausar || !btnModalRetomar) return;
        btnModalPausar.disabled = !s || s.estado !== ESTADOS.EM_ANDAMENTO;
        btnModalRetomar.disabled = !s || s.estado !== ESTADOS.PAUSADA;
    }

    if (btnAbrirTelaJogo) btnAbrirTelaJogo.addEventListener("click", abrirModalJogo);
    if (btnModalFechar) btnModalFechar.addEventListener("click", fecharModalJogo);
    if (btnModalIrConcluir) btnModalIrConcluir.addEventListener("click", fecharModalJogo);

    if (btnModalPausar) btnModalPausar.addEventListener("click", () => btnPausar.click());
    if (btnModalRetomar) btnModalRetomar.addEventListener("click", () => btnRetomar.click());

    if (btnModalFullscreen && modalJogo) {
        btnModalFullscreen.addEventListener("click", () => {
            if (!document.fullscreenElement) {
                modalJogo.requestFullscreen().catch(() => { });
            } else {
                document.exitFullscreen().catch(() => { });
            }
        });
    }

    // Adicionar participante
    btnAddParticipante.addEventListener("click", () => {
        const res = adicionarParticipanteLista(
            estadoUI.participantesSelecionados,
            inputParticipante.value
        );
        if (!res.ok) {
            exibirMensagem(res.mensagem, "erro");
            return;
        }
        estadoUI.participantesSelecionados = res.lista;
        inputParticipante.value = "";
        limparMensagem();
        renderizarParticipantes();
    });

    // Iniciar sessão
    btnIniciar.addEventListener("click", () => {
        const res = iniciarSessao(
            {
                cuidador: inputCuidador.value,
                participantes: estadoUI.participantesSelecionados,
                atividade: selectAtividade.value,
                dificuldade: selectDificuldade.value
            },
            estadoUI.sessaoAtiva
        );

        if (!res.ok) {
            exibirMensagem(res.mensagem, "erro");
            return;
        }

        estadoUI.sessaoAtiva = res.sessao;
        estadoUI.resumoResultadoJogo = null;
        chkTerminado.checked = false;
        chkConfirmado.checked = false;

        if (
            typeof JogosCognitivos !== "undefined" &&
            areaJogo &&
            JogosCognitivos.suportaJogo(res.sessao.atividade)
        ) {
            chkTerminado.disabled = true;
            if (modalConclusao) modalConclusao.classList.add("oculto");
            if (modalTitulo) {
                modalTitulo.textContent = `${res.sessao.atividade} — ${res.sessao.dificuldade}`;
            }
            if (modalInfo) {
                modalInfo.textContent = `Participantes: ${res.sessao.participantes.join(", ")} | Cuidador: ${res.sessao.cuidador}`;
            }
            if (btnAbrirTelaJogo) btnAbrirTelaJogo.classList.remove("oculto");

            JogosCognitivos.iniciar(
                res.sessao.atividade,
                res.sessao.dificuldade,
                areaJogo,
                (resumo) => {
                    estadoUI.resumoResultadoJogo = resumo;
                    chkTerminado.checked = true;
                    if (modalResumo) modalResumo.textContent = resumo;
                    if (modalConclusao) modalConclusao.classList.remove("oculto");
                    exibirMensagem(`${resumo} Marque a confirmação e clique em Concluir.`, "sucesso");
                }
            );

            sincronizarBotoesModal();
            abrirModalJogo();
        } else {
            chkTerminado.disabled = false;
            if (btnAbrirTelaJogo) btnAbrirTelaJogo.classList.add("oculto");
            fecharModalJogo();
            if (typeof JogosCognitivos !== "undefined" && areaJogo) {
                JogosCognitivos.limpar(areaJogo);
            }
        }

        exibirMensagem(res.mensagem, "sucesso");
        atualizarPainelSessao();
    });

    // Pausar sessão
    btnPausar.addEventListener("click", () => {
        const res = pausarSessao(estadoUI.sessaoAtiva);
        if (!res.ok) {
            exibirMensagem(res.mensagem, "erro");
            return;
        }
        estadoUI.sessaoAtiva = res.sessao;
        if (typeof JogosCognitivos !== "undefined") {
            JogosCognitivos.definirPausado(true);
        }
        exibirMensagem(res.mensagem, "sucesso");
        atualizarPainelSessao();
        sincronizarBotoesModal();
    });

    // Retomar sessão
    btnRetomar.addEventListener("click", () => {
        const res = retomarSessao(estadoUI.sessaoAtiva);
        if (!res.ok) {
            exibirMensagem(res.mensagem, "erro");
            return;
        }
        estadoUI.sessaoAtiva = res.sessao;
        if (typeof JogosCognitivos !== "undefined") {
            JogosCognitivos.definirPausado(false);
        }
        exibirMensagem(res.mensagem, "sucesso");
        atualizarPainelSessao();
        sincronizarBotoesModal();
    });

    // Concluir sessão
    btnConcluir.addEventListener("click", () => {
        const res = concluirSessao(estadoUI.sessaoAtiva, {
            exercicioTerminado: chkTerminado.checked,
            confirmado: chkConfirmado.checked,
            resumoResultado: estadoUI.resumoResultadoJogo
        });

        if (!res.ok) {
            exibirMensagem(res.mensagem, "erro");
            return;
        }

        encaminharParaHistorico(res.sessao, res.mensagem);
    });

    // Cancelar sessão (com confirmação — RF05 / HU06)
  const caixaCancelamento = document.getElementById("caixa-confirmar-cancelamento");

  btnCancelar.addEventListener("click", () => {
    if (!estadoUI.sessaoAtiva) return;
    caixaCancelamento.classList.remove("oculto");
  });

  document.getElementById("btn-voltar-cancelamento").addEventListener("click", () => {
    caixaCancelamento.classList.add("oculto");
  });

  document.getElementById("btn-confirmar-cancelamento").addEventListener("click", () => {
    caixaCancelamento.classList.add("oculto");
    const res = cancelarSessao(estadoUI.sessaoAtiva);
    if (!res.ok) {
      exibirMensagem(res.mensagem, "erro");
      return;
    }
    encaminharParaHistorico(res.sessao, res.mensagem);
  });

    // Consulta do histórico
    btnFiltrar.addEventListener("click", () => {
        estadoUI.filtroAtual = inputFiltro.value;
        renderizarHistorico();
    });

    btnLimparFiltro.addEventListener("click", () => {
        inputFiltro.value = "";
        estadoUI.filtroAtual = "";
        renderizarHistorico();
    });

    btnFecharDetalhes.addEventListener("click", () => {
        document.getElementById("detalhes-sessao").classList.add("oculto");
    });

    renderizarParticipantes();
    atualizarPainelSessao();
    renderizarHistorico();
}

function encaminharParaHistorico(sessaoFinalizada, mensagemBase) {
    const reg = registrarSessaoNoHistorico(estadoUI.historico, sessaoFinalizada);
    if (!reg.ok) {
        exibirMensagem(reg.mensagem, "erro");
        return;
    }

    if (!salvarHistoricoLocal(reg.historico)) {
    exibirMensagem(
      "Falha ao salvar o registro no histórico. A sessão continua ativa; tente novamente.",
      "erro"
    );
    return;
  }

  estadoUI.historico = reg.historico;
  estadoUI.sessaoAtiva = null;
    estadoUI.resumoResultadoJogo = null;

    const areaJogo = document.getElementById("area-jogo");
    if (typeof JogosCognitivos !== "undefined" && areaJogo) {
        JogosCognitivos.limpar(areaJogo);
    }

    const modalJogo = document.getElementById("modal-jogo");
    if (modalJogo) modalJogo.classList.add("oculto");
    if (document.fullscreenElement) {
        document.exitFullscreen().catch(() => { });
    }

    const btnAbrirTelaJogo = document.getElementById("btn-abrir-tela-jogo");
    if (btnAbrirTelaJogo) btnAbrirTelaJogo.classList.add("oculto");

    estadoUI.participantesSelecionados = [];
    document.getElementById("cuidador").value = "";
    document.getElementById("atividade").value = "";
    document.getElementById("dificuldade").value = "";

    const chkTerminado = document.getElementById("chk-exercicio-terminado");
    chkTerminado.checked = false;
    chkTerminado.disabled = false;
    document.getElementById("chk-confirmar-conclusao").checked = false;

    exibirMensagem(mensagemBase, "sucesso");
    renderizarParticipantes();
    atualizarPainelSessao();
    renderizarHistorico();
}

function exibirMensagem(texto, tipo) {
    const box = document.getElementById("mensagem-validacao");
    box.textContent = texto;
    box.className = `alerta ${tipo === "erro" ? "alerta-erro" : "alerta-sucesso"}`;
}

function limparMensagem() {
    const box = document.getElementById("mensagem-validacao");
    box.textContent = "";
    box.className = "alerta oculto";
}

function renderizarParticipantes() {
    const ul = document.getElementById("lista-participantes");
    ul.innerHTML = "";

    estadoUI.participantesSelecionados.forEach((nome, indice) => {
        const li = document.createElement("li");
        li.className = "tag";
        li.textContent = nome;

        const btnRemover = document.createElement("button");
        btnRemover.type = "button";
        btnRemover.textContent = "×";
        btnRemover.title = `Remover ${nome}`;
        btnRemover.addEventListener("click", () => {
            estadoUI.participantesSelecionados.splice(indice, 1);
            renderizarParticipantes();
        });

        li.appendChild(btnRemover);
        ul.appendChild(li);
    });
}

function atualizarPainelSessao() {
    const s = estadoUI.sessaoAtiva;
    const badge = document.getElementById("badge-estado");
    const resumo = document.getElementById("resumo-sessao-ativa");
    const controlesConclusao = document.getElementById("controles-conclusao");

    const btnIniciar = document.getElementById("btn-iniciar");
    const btnPausar = document.getElementById("btn-pausar");
    const btnRetomar = document.getElementById("btn-retomar");
    const btnConcluir = document.getElementById("btn-concluir");
    const btnCancelar = document.getElementById("btn-cancelar");

    if (!s) {
        badge.textContent = "Sem sessão ativa";
        badge.className = "badge badge-neutro";
        resumo.innerHTML = "Preencha os dados acima e clique em <strong>Iniciar Sessão</strong>.";
        controlesConclusao.classList.add("oculto");
    document.getElementById("caixa-confirmar-cancelamento").classList.add("oculto");

    btnIniciar.disabled = false;
        btnPausar.disabled = true;
        btnRetomar.disabled = true;
        btnConcluir.disabled = true;
        btnCancelar.disabled = true;
        return;
    }

    badge.textContent = s.estado;
    badge.className =
        s.estado === ESTADOS.EM_ANDAMENTO
            ? "badge badge-andamento"
            : "badge badge-pausada";

    resumo.innerHTML = `
    <strong>ID:</strong> ${escaparHtml(s.id)}<br>
    <strong>Cuidador:</strong> ${escaparHtml(s.cuidador)}<br>
    <strong>Participantes:</strong> ${escaparHtml(s.participantes.join(", "))}<br>
    <strong>Atividade:</strong> ${escaparHtml(s.atividade)} (${escaparHtml(s.dificuldade)})
  `;

    controlesConclusao.classList.remove("oculto");

    btnIniciar.disabled = true;
    btnPausar.disabled = s.estado !== ESTADOS.EM_ANDAMENTO;
    btnRetomar.disabled = s.estado !== ESTADOS.PAUSADA;
    btnConcluir.disabled = s.estado !== ESTADOS.EM_ANDAMENTO;
    btnCancelar.disabled = false;
}

function renderizarHistorico() {
    const container = document.getElementById("lista-historico");
    const registros = consultarHistorico(estadoUI.historico, estadoUI.filtroAtual);

    container.innerHTML = "";

    if (registros.length === 0) {
        container.innerHTML = `<p class="resumo-ativo">Nenhuma sessão encontrada no histórico.</p>`;
        return;
    }

    registros.forEach((sessao) => {
        const div = document.createElement("div");
        div.className = "item-historico";

        const classeBadge =
            sessao.estado === ESTADOS.CONCLUIDA ? "badge-concluida" : "badge-cancelada";

        div.innerHTML = `
      <div>
        <strong>${escaparHtml(sessao.atividade)}</strong>
        <span class="badge ${classeBadge}">${escaparHtml(sessao.estado)}</span>
        <p>Participantes: ${escaparHtml(sessao.participantes.join(", "))} | Data: ${escaparHtml(sessao.data)}</p>
      </div>
    `;

        const btnDetalhes = document.createElement("button");
        btnDetalhes.type = "button";
        btnDetalhes.className = "btn btn-secundario btn-pequeno";
        btnDetalhes.textContent = "Ver detalhes";
        btnDetalhes.addEventListener("click", () => mostrarDetalhesSessao(sessao));

        div.appendChild(btnDetalhes);
        container.appendChild(div);
    });
}

function mostrarDetalhesSessao(sessao) {
    const box = document.getElementById("detalhes-sessao");
    const conteudo = document.getElementById("conteudo-detalhes");

    conteudo.innerHTML = `
    <p><strong>Identificador:</strong> ${escaparHtml(sessao.id)}</p>
    <p><strong>Data:</strong> ${escaparHtml(sessao.data)}</p>
    <p><strong>Cuidador:</strong> ${escaparHtml(sessao.cuidador)}</p>
    <p><strong>Participantes:</strong> ${escaparHtml(sessao.participantes.join(", "))}</p>
    <p><strong>Atividade:</strong> ${escaparHtml(sessao.atividade)}</p>
    <p><strong>Dificuldade:</strong> ${escaparHtml(sessao.dificuldade)}</p>
    <p><strong>Estado:</strong> ${escaparHtml(sessao.estado)}</p>
    <p><strong>Resultado de conclusão:</strong> ${escaparHtml(sessao.resultadoConclusao ? sessao.resultadoConclusao : "Sem resultado de conclusão")}</p>
  `;

    box.classList.remove("oculto");
}

document.addEventListener("DOMContentLoaded", inicializarInterface);
