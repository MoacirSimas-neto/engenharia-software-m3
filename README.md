# Jogos e Exercícios de Estímulos Cognitivos — Lar do Seu Doca

Artefatos das duas Provas de Conceito (PoCs) do projeto de extensão do Lar do Seu Doca, desenvolvido na disciplina Engenharia de Software I (UNIVALI), Prof. Roger Anderson Schmidt. Equipe C#.

Este repositório cobre estritamente as PoCs (Capítulo 7 do relatório). O produto final, com os três jogos previstos, é trabalho futuro.

## Provas de Conceito

- **PoC 01 — Gerenciamento de Sessões Cognitivas:** o cuidador (fictício) informa um ou dois idosos, escolhe a atividade e a dificuldade, e inicia, pausa, retoma, cancela ou conclui a sessão, com validação dos dados e bloqueio de transições inválidas. Memória Visual e Associação de Palavras têm jogos interativos; Sequência Lógica apenas simula o término do exercício.
- **PoC 02 — Registro e Consulta do Histórico:** ao concluir ou cancelar uma sessão, ela é gravada no `localStorage` do navegador (identificador, data, cuidador, participantes, atividade, dificuldade, estado). O histórico pode ser consultado por participante, com detalhes de cada sessão.

Todos os dados são fictícios. Não há login real, banco de dados externo nem validação clínica.

## Tecnologias

HTML, CSS e JavaScript puro (sem frameworks), `localStorage` para persistência.

Arquivos: `index.html`, `estilo.css`, `script.js`, `jogos.js`, `testes.js`. O arquivo `Jogo_Cognitivo_M3.zip` contém os mesmos cinco arquivos.

## Como executar

1. Baixe o repositório ou o `Jogo_Cognitivo_M3.zip` e extraia os arquivos em uma mesma pasta.
2. Abra `index.html` em um navegador atualizado (testado no Chromium). Não é necessário servidor.

## Como executar os testes

Abra `index.html` e use o botão de verificações automatizadas ("Executar Testes"). Os resultados aparecem na tela e no console. São 8 testes unitários (T01 a T08), 2 de integração (I01 e I02) e 4 de regressão (R01 a R04: limite de dois participantes, falha de gravação, escape de HTML e confirmação de cancelamento), com dados fictícios e chave de armazenamento isolada.

## Resultados dos testes realizados (01/12/2026)

- Pela interface, em Chromium (modo headless): 10 de 10 verificações aprovadas, sem erros no console.
- Em Node.js, com simulação do `localStorage` e do documento HTML: 10 de 10 aprovadas.
- Fluxo percorrido no navegador: validação de campos, iniciar, pausar, retomar, cancelar e concluir (Sequência Lógica simulada); os registros permaneceram após recarregar a página.
- Não realizados em 01/12/2026: teste de falha de gravação no `localStorage` (realizado em 02/12/2026, ver abaixo), testes em outros navegadores e validação com o Lar do Seu Doca.

## Correções de 02/12/2026
- Sessões limitadas a um ou dois participantes (RF03, RN01).
- Falha de gravação no `localStorage` agora exibe erro, mantém a sessão ativa e permite nova tentativa sem duplicar o registro.
- Nomes informados são escapados antes de serem exibidos (sem interpretação de HTML).
- Cancelamento pede confirmação.
- Bateria atualizada: 14 verificações (T01–T08, I01–I02, R01–R04); 14 de 14 aprovadas em Chrome (modo headless).
