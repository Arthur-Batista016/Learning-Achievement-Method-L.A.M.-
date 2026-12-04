export const formats = new Map([
  ['verdadeiro-falso', { title: 'Verdadeiro ou Falso', description: 'Leia cada afirmação e decida se ela é verdadeira ou falsa.' }],
  ['associe', { title: 'Associe os Pares', description: 'Relacione cada conceito à resposta correspondente. Cada opção deve ser usada uma vez.' }],
]);

const statements = [
  [
    ['Planejar as refeições ajuda a evitar o desperdício de alimentos.', true],
    ['Pilhas usadas podem ser descartadas na pia.', false],
    ['A energia solar é uma fonte renovável.', true],
    ['Reutilizar significa descartar um produto após o primeiro uso.', false],
    ['Cascas de frutas podem ser usadas para fazer composto orgânico.', true],
  ],
  [
    ['“Good morning” significa “Bom dia”.', true],
    ['“Water” significa “leite”.', false],
    ['Em “She is from Brazil”, o verbo to be está correto.', true],
    ['A forma plural de “child” é “childs”.', false],
    ['“Where do you live?” pergunta onde alguém mora.', true],
  ],
  [
    ['O resultado de 7 × 6 é 42.', true],
    ['A metade de 54 é 24.', false],
    ['Um quarto de 80 é igual a 20.', true],
    ['A fração 2/4 equivale a 3/4.', false],
    ['Um retângulo de 5 m por 3 m tem 15 m² de área.', true],
  ],
  [
    ['Um byte possui oito bits.', true],
    ['Arquivos .mp3 são usados principalmente para fotografias.', false],
    ['Uma planilha organiza dados em linhas e colunas.', true],
    ['Fazer backup muda a resolução da tela.', false],
    ['Atualizações de software podem corrigir falhas de segurança.', true],
  ],
];

const pairSets = [
  [['Compostagem', 'Transformar resíduos orgânicos em adubo'], ['Energia solar', 'Usar a luz do Sol para gerar energia'], ['Reutilização', 'Usar novamente um produto que ainda serve'], ['Ponto de coleta', 'Local apropriado para entregar pilhas usadas'], ['Planejamento das refeições', 'Evitar compras e sobras desnecessárias']],
  [['Good morning', 'Bom dia'], ['Thank you', 'Obrigado'], ['See you tomorrow', 'Até amanhã'], ['Book', 'Livro'], ['Water', 'Água']],
  [['45 + 27', '72'], ['96 − 38', '58'], ['81 ÷ 9', '9'], ['Metade de 54', '27'], ['25% de 80', '20']],
  [['Navegador', 'Acessar páginas da web'], ['Backup', 'Guardar uma cópia dos arquivos'], ['Wi-Fi', 'Conectar dispositivos por uma rede sem fio'], ['Planilha', 'Organizar dados em linhas e colunas'], ['JPEG', 'Armazenar fotografias']],
];

export function gameContent(game, catalog) {
  if (game.quiz == null) return null;
  if (game.formato === 'quiz') return catalog[game.quiz] ?? null;
  if (game.formato === 'verdadeiro-falso') {
    const entries = statements[game.quiz];
    if (!entries) return null;
    return { questions:entries.map(([question,truth]) => ({question,options:['Verdadeiro','Falso'],answer:truth ? 0 : 1})) };
  }
  if (game.formato === 'associe') {
    const pairs = pairSets[game.quiz];
    if (!pairs) return null;
    const options = [2,4,1,0,3].map(index => pairs[index][1]);
    return { questions:pairs.map(([question,match]) => ({question,options,answer:options.indexOf(match)})) };
  }
  return null;
}
