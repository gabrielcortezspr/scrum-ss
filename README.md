# 🧺 Varal · Semana

Um quadro de **stickers** pendurados em **varais**. Cada papel é uma entrega e mostra:

- **de qual projeto** é (a cor do papel é a cor do projeto)
- **os responsáveis**
- **de qual semana** é, com um carimbo `W49`, `W50`… (semana ISO do ano)

Você arrasta os stickers de um varal pro outro, eles balançam, e serve pra fazer uma **reunião rápida de 15 min**.

## Primeiro passo: cadastrar pessoas e projetos

Edite o arquivo **`config.js`** com os nomes reais:

```js
pessoas:  [ { nome: 'Ana', cor: 'azul' }, { nome: 'Bruno', cor: 'rosa' } ],
projetos: [ { nome: 'Site', cor: 'amarelo' }, { nome: 'App', cor: 'azul' } ],
```

Quem abrir o app já vê essas pessoas e projetos. Dá pra ajustar dentro do app também (⋯ → Pessoas e projetos), mas essa mudança vale só naquele navegador.

## Como rodar (Windows)

1. Ter o **Python 3** instalado (marcando *Add python.exe to PATH* na instalação).
2. Dar dois cliques no **`iniciar.bat`**.

Na primeira vez ele cria o ambiente virtual `.venv` sozinho. Depois sobe o servidor e abre o navegador em `http://localhost:8765`. **Deixe a janela preta aberta** enquanto estiverem usando.

- **`iniciar-rede.bat`**: o mesmo, mas libera pra outras pessoas da rede abrirem pelo IP que aparece na janela (ex.: `http://192.168.0.10:8765`). O Windows pode perguntar sobre o firewall na primeira vez: permita em *rede privada*. Todo mundo vê e edita o **mesmo quadro**, que se atualiza sozinho a cada poucos segundos.
- Os dados ficam em **`dados/varal.json`**, com uma cópia por dia em `dados/backups/` (guarda as últimas 60).
- Não precisa instalar nenhum pacote: o servidor usa só a biblioteca padrão do Python.

> Dá pra abrir o `index.html` direto, sem servidor, mas aí os dados ficam só naquele navegador.

## Como usar

- **Semana**: no topo você navega `‹ Week 49 ›`. O quadro mostra os stickers da semana **e** os de semanas anteriores que ainda não foram entregues, com a marcação “↪ vem da W48”. O botão **Todas** mostra tudo. Também dá pra filtrar por **projeto** ou por **pessoa**.
- **＋ Sticker**: escolha o título, o projeto, os responsáveis, a semana e o varal.
- **Varais**: Na fila → Em andamento → Travado → Entregue. Arraste os stickers entre eles.
- **Clique num sticker** pra abrir:
  - **Projeto, responsáveis, semana e status**: tudo editável.
  - **Pendências**: adicione (Enter), escolha quem fica com cada uma, marque como feita ✓ ou apague. Duplo clique edita o texto.
  - **O que a gente falou**: escolha quem está falando e anote. O histórico fica agrupado por semana.
- **Começar reunião**: cronômetro de 15 min passando pelos stickers em aberto, agrupados por projeto (← → navega). No fim aparece um resumo com o que mudou e os responsáveis de cada coisa.
- **Pastas**: cada projeto vira uma pasta. Abrindo uma pasta, todos os papéis daquele projeto saem em sequência, do primeiro ao último, **amarrados por um barbante** e separados por etiquetas de semana. Dá pra ver como o projeto foi andando. Clique num papel pra abrir os detalhes.
- **Histórico**: uma ficha por semana (Week 49, Week 48…) com tudo que aconteceu: stickers, entregas, pendências resolvidas, anotações, **responsáveis** e as reuniões da semana. Tem botão pra **copiar o resumo da semana** e colar no chat.
- **⋯ → Exportar/Importar backup**: salva e restaura tudo num arquivo `.json`.

Atalhos: `N` novo sticker · `Esc` fecha · `← →` navega na reunião.

## Onde ficam os dados

Rodando pelo `iniciar.bat`: no arquivo `dados/varal.json`, na pasta do projeto. Pra levar pra outro computador, copie a pasta `dados/` ou use ⋯ → Exportar/Importar backup.

As preferências de tela (semana escolhida, filtros, quem está falando) ficam em cada navegador.

