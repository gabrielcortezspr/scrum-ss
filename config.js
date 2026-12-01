/* ============ Cadastros pré-prontos do Varal ============
 * Edite esta lista e salve: quem abrir o app já vê essas pessoas e projetos.
 * (Dá pra ajustar também dentro do app em ⋯ → Pessoas e projetos.)
 *
 * Cores de pessoa:  azul, rosa, verde, laranja, roxo, ciano, marrom  (ou um #hex)
 * Cores de projeto: amarelo, rosa, azul, verde, lilas, laranja, bege (ou um #hex)
 *   → a cor do projeto vira a cor do papel do sticker.
 */
window.VARAL_CONFIG = {
  pessoas: [
    { nome: 'Pessoa 1', cor: 'azul' },
    { nome: 'Pessoa 2', cor: 'rosa' },
    { nome: 'Pessoa 3', cor: 'verde' },
  ],

  projetos: [
    { nome: 'Projeto A', cor: 'amarelo' },
    { nome: 'Projeto B', cor: 'azul' },
    { nome: 'Projeto C', cor: 'verde' },
    { nome: 'Projeto D', cor: 'lilas' },
  ],

  // Duração da reunião rápida, em minutos
  minutosReuniao: 15,
};
