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

## Como usar

Abra o `index.html` no navegador. Não precisa instalar nada.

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

Os stickers, as anotações e o histórico ficam salvos **no navegador** (localStorage) de quem está usando. A ideia é rodar a reunião numa tela só, compartilhada. Pra levar os dados pra outro computador, use Exportar/Importar backup.

## Publicar (opcional)

Dá pra hospedar de graça no GitHub Pages: *Settings → Pages → Branch `main` / root*.
