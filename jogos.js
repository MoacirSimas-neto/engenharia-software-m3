/* ==========================================================================
   MÓDULO DE JOGOS COGNITIVOS (MEMÓRIA VISUAL E ASSOCIAÇÃO DE PALAVRAS)
   ========================================================================== */

const JogosCognitivos = (() => {
    let pausado = false;
    let containerAtual = null;

    const SIMBOLOS_MEMORIA = ["🍎", "🐶", "🚗", "🌻", "🎸", "⚽", "📚", "☀️"];

    const BANCO_PALAVRAS = [
        { palavra: "Café", opcoes: ["Xícara", "Martelo", "Sapato", "Nuvem"], correta: "Xícara" },
        { palavra: "Chuva", opcoes: ["Guarda-chuva", "Travesseiro", "Garfo", "Caderno"], correta: "Guarda-chuva" },
        { palavra: "Médico", opcoes: ["Hospital", "Padaria", "Cinema", "Estádio"], correta: "Hospital" },
        { palavra: "Livro", opcoes: ["Biblioteca", "Piscina", "Garagem", "Cozinha"], correta: "Biblioteca" },
        { palavra: "Peixe", opcoes: ["Aquário", "Gaiola", "Armário", "Estrada"], correta: "Aquário" },
        { palavra: "Chave", opcoes: ["Cadeado", "Tapete", "Espelho", "Lâmpada"], correta: "Cadeado" },
        { palavra: "Pincel", opcoes: ["Tinta", "Areia", "Açúcar", "Vento"], correta: "Tinta" },
        { palavra: "Relógio", opcoes: ["Horas", "Cores", "Sabores", "Cheiros"], correta: "Horas" }
    ];

    function embaralhar(lista) {
        const copia = [...lista];
        for (let i = copia.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [copia[i], copia[j]] = [copia[j], copia[i]];
        }
        return copia;
    }

    function suportaJogo(atividade) {
        return atividade === "Memória Visual" || atividade === "Associação de Palavras";
    }

    function definirPausado(estadoPausa) {
        pausado = estadoPausa;
        if (!containerAtual) return;
        containerAtual.classList.toggle("jogo-pausado", pausado);
    }

    function limpar(container) {
        pausado = false;
        containerAtual = null;
        if (container) {
            container.innerHTML = "";
            container.classList.add("oculto");
            container.classList.remove("jogo-pausado");
        }
    }

    function iniciar(atividade, dificuldade, container, onConcluirJogo) {
        limpar(container);
        if (!suportaJogo(atividade)) return;

        containerAtual = container;
        container.classList.remove("oculto");

        if (atividade === "Memória Visual") {
            iniciarMemoriaVisual(dificuldade, container, onConcluirJogo);
        } else if (atividade === "Associação de Palavras") {
            iniciarAssociacaoPalavras(dificuldade, container, onConcluirJogo);
        }
    }

    /* ------------------------------------------------------------------------
       JOGO 1: MEMÓRIA VISUAL
       Fácil: 4 pares | Média: 6 pares | Difícil: 8 pares
       ------------------------------------------------------------------------ */
    function iniciarMemoriaVisual(dificuldade, container, onConcluirJogo) {
        const qtdPares = dificuldade === "Fácil" ? 4 : dificuldade === "Média" ? 6 : 8;
        const selecionados = SIMBOLOS_MEMORIA.slice(0, qtdPares);
        const cartas = embaralhar([...selecionados, ...selecionados]).map((simbolo, idx) => ({
            idx,
            simbolo,
            virada: false,
            combinada: false
        }));

        let primeiraCarta = null;
        let bloqueado = false;
        let tentativas = 0;
        let paresEncontrados = 0;

        function renderizar() {
            container.innerHTML = `
        <div class="jogo-cabecalho">
          <strong>Memória Visual (${dificuldade})</strong>
          <span>Pares: ${paresEncontrados}/${qtdPares} | Tentativas: ${tentativas}</span>
        </div>
        <div class="grade-memoria" style="grid-template-columns: repeat(4, 1fr);"></div>
      `;

            const grade = container.querySelector(".grade-memoria");

            cartas.forEach((carta) => {
                const btn = document.createElement("button");
                btn.type = "button";
                btn.className = "carta-memoria";
                if (carta.virada || carta.combinada) btn.classList.add("virada");
                if (carta.combinada) btn.classList.add("combinada");

                btn.textContent = carta.virada || carta.combinada ? carta.simbolo : "?";
                btn.disabled = carta.virada || carta.combinada;

                btn.addEventListener("click", () => {
                    if (pausado || bloqueado || carta.virada || carta.combinada) return;

                    carta.virada = true;
                    renderizar();

                    if (!primeiraCarta) {
                        primeiraCarta = carta;
                        return;
                    }

                    tentativas++;

                    if (primeiraCarta.simbolo === carta.simbolo) {
                        primeiraCarta.combinada = true;
                        carta.combinada = true;
                        primeiraCarta = null;
                        paresEncontrados++;
                        renderizar();

                        if (paresEncontrados === qtdPares) {
                            const resumo = `Memória Visual (${dificuldade}) concluída em ${tentativas} tentativas.`;
                            onConcluirJogo(resumo);
                        }
                    } else {
                        bloqueado = true;
                        const cartaAnterior = primeiraCarta;
                        primeiraCarta = null;

                        setTimeout(() => {
                            cartaAnterior.virada = false;
                            carta.virada = false;
                            bloqueado = false;
                            renderizar();
                        }, 700);
                    }
                });

                grade.appendChild(btn);
            });
        }

        renderizar();
    }

    /* ------------------------------------------------------------------------
       JOGO 2: ASSOCIAÇÃO DE PALAVRAS
       Fácil: 4 rodadas | Média: 6 rodadas | Difícil: 8 rodadas
       ------------------------------------------------------------------------ */
    function iniciarAssociacaoPalavras(dificuldade, container, onConcluirJogo) {
        const totalRodadas = dificuldade === "Fácil" ? 4 : dificuldade === "Média" ? 6 : 8;
        const perguntas = embaralhar(BANCO_PALAVRAS).slice(0, totalRodadas);

        let indiceAtual = 0;
        let acertos = 0;
        let bloqueado = false;

        function renderizar() {
            if (indiceAtual >= perguntas.length) {
                container.innerHTML = `
          <div class="jogo-cabecalho">
            <strong>Associação de Palavras (${dificuldade})</strong>
            <span>Finalizado</span>
          </div>
          <p class="feedback-jogo">Você concluiu todas as rodadas com <strong>${acertos}/${totalRodadas}</strong> acertos.</p>
        `;
                return;
            }

            const atual = perguntas[indiceAtual];
            const opcoes = embaralhar(atual.opcoes);

            container.innerHTML = `
        <div class="jogo-cabecalho">
          <strong>Associação de Palavras (${dificuldade})</strong>
          <span>Rodada: ${indiceAtual + 1}/${totalRodadas} | Acertos: ${acertos}</span>
        </div>
        <p class="enunciado-palavra">Qual palavra melhor se associa a:</p>
        <div class="palavra-alvo">${atual.palavra}</div>
        <div class="opcoes-palavras"></div>
      `;

            const boxOpcoes = container.querySelector(".opcoes-palavras");

            opcoes.forEach((opcao) => {
                const btn = document.createElement("button");
                btn.type = "button";
                btn.className = "btn-opcao-palavra";
                btn.textContent = opcao;

                btn.addEventListener("click", () => {
                    if (pausado || bloqueado) return;
                    bloqueado = true;

                    if (opcao === atual.correta) {
                        acertos++;
                        btn.classList.add("correta");
                    } else {
                        btn.classList.add("incorreta");
                    }

                    setTimeout(() => {
                        indiceAtual++;
                        bloqueado = false;
                        renderizar();

                        if (indiceAtual >= perguntas.length) {
                            const resumo = `Associação de Palavras (${dificuldade}) concluída: ${acertos}/${totalRodadas} acertos.`;
                            onConcluirJogo(resumo);
                        }
                    }, 650);
                });

                boxOpcoes.appendChild(btn);
            });
        }

        renderizar();
    }

    return { suportaJogo, iniciar, definirPausado, limpar };
})();
