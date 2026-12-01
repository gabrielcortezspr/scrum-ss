# 🧺 Varal · Daily

Um kanban de projetos em formato de **varal**: cada projeto é um cartãozinho de papel pendurado por um prendedor. Você arrasta de um varal pro outro, ele balança, a corda vibra… e serve pra fazer uma **daily rápida de 15 minutos**.

## Como usar

Abra o `index.html` no navegador. Não precisa instalar nada.

- **Varais**: Na fila → Em andamento → Travado → Entregue. Arraste os cards entre eles.
- **Clique num card** pra abrir o projeto e ver:
  - **Pendências**: adicione (Enter), escolha quem fica com ela, marque como feita ✓ ou apague. Duplo clique edita o texto.
  - **O que a gente falou**: escolha quem tá falando e anote. Fica tudo num histórico por dia, junto com o registro automático de movimentações e pendências resolvidas.
- **Começar daily**: abre o modo reunião com cronômetro de 15 min e passa projeto por projeto (← → no teclado). No fim aparece um **resumo**: o que foi resolvido, as novas pendências, as anotações e quem ficou com o quê. Dá pra **copiar o resumo** e colar no chat.
- **Histórico**: todas as dailies anteriores e tudo que já foi resolvido.
- **⋯ → Equipe**: muda os nomes e as cores das pessoas.
- **⋯ → Exportar/Importar backup**: salva/restaura tudo num arquivo `.json`.

Atalhos: `N` novo projeto · `Esc` fecha · `← →` navega na daily.

## Onde ficam os dados

Tudo fica salvo **no navegador** (localStorage) de quem está usando. A ideia é rodar a daily numa tela só (a de quem compartilha). Pra levar os dados pra outro computador, use Exportar/Importar backup.

## Publicar (opcional)

Dá pra hospedar de graça no GitHub Pages: *Settings → Pages → Branch `main` / root*.
