export const quizzes = [
  { subject: 'ODS', title: 'Consumo responsável', question: 'Qual ação reduz a geração diária de resíduos?', options: ['Usar garrafas reutilizáveis', 'Trocar de garrafa a cada uso', 'Misturar resíduos recicláveis com lixo comum'], answer: 0 },
  { subject: 'Línguas Estrangeiras', title: 'Inglês no dia a dia', question: 'Como se diz “bom dia” em inglês?', options: ['Good night', 'Good morning', 'Goodbye'], answer: 1 },
  { subject: 'Matemática', title: 'Operações básicas', question: 'Quanto é 7 × 6?', options: ['36', '48', '42'], answer: 2 },
  { subject: 'Tecnologia', title: 'Informação digital', question: 'Qual unidade pode representar o tamanho de um arquivo?', options: ['Metro', 'Megabyte', 'Segundos'], answer: 1 },
];
export const quizPrefix = 'lam-quiz:';

const extraQuestions = [
  [
    ['Onde descartar pilhas usadas?', ['Na pia', 'Em um ponto de coleta apropriado', 'Em um terreno vazio'], 1],
    ['Qual atitude ajuda a economizar água?', ['Fechar a torneira ao escovar os dentes', 'Deixar a torneira aberta ao ensaboar a louça', 'Lavar a calçada com mangueira'], 0],
    ['Qual prática pode reduzir o desperdício de alimentos?', ['Comprar sempre em dobro', 'Ignorar o que já está na geladeira', 'Planejar refeições antes de comprar'], 2],
    ['Qual fonte de energia é renovável?', ['Carvão mineral', 'Energia solar', 'Petróleo'], 1],
    ['Qual opção pode reduzir emissões em um trajeto curto?', ['Ir a pé quando for seguro', 'Usar um carro sozinho', 'Deixar o motor ligado enquanto espera'], 0],
    ['O que significa reutilizar?', ['Jogar fora após um único uso', 'Comprar um produto novo', 'Usar novamente algo que ainda serve'], 2],
    ['Qual material pode virar composto orgânico?', ['Cacos de vidro', 'Cascas de frutas', 'Pilhas usadas'], 1],
    ['Qual atitude combate o desperdício de energia?', ['Apagar a luz ao sair de um cômodo', 'Manter a TV ligada sem ninguém assistir', 'Deixar todos os aparelhos em uso'], 0],
    ['Qual é uma característica do consumo responsável?', ['Priorizar a troca frequente de aparelhos', 'Comprar sempre pela embalagem', 'Avaliar a necessidade e a durabilidade antes da compra'], 2],
  ],
  [
    ['Como se diz “obrigado” em inglês?', ['Thank you', 'Excuse me', 'See you'], 0],
    ['Complete: “I ___ a student.”', ['is', 'are', 'am'], 2],
    ['Qual palavra quer dizer “livro”?', ['Chair', 'Book', 'Door'], 1],
    ['Como se diz “até amanhã”?', ['See you tomorrow', 'Good morning', 'Good luck'], 0],
    ['Qual é o plural de “child”?', ['Childs', 'Childes', 'Children'], 2],
    ['Qual palavra significa “água”?', ['Bread', 'Water', 'Milk'], 1],
    ['Complete: “She ___ from Brazil.”', ['is', 'am', 'are'], 0],
    ['Qual frase pergunta “Onde você mora?”', ['What do you do?', 'How are you?', 'Where do you live?'], 2],
    ['Qual palavra indica uma cor?', ['Window', 'Yellow', 'Yesterday'], 1],
  ],
  [
    ['Quanto é 45 + 27?', ['62', '72', '82'], 1],
    ['Quanto é 96 − 38?', ['58', '68', '54'], 0],
    ['Quanto é 81 ÷ 9?', ['7', '8', '9'], 2],
    ['Qual é a metade de 54?', ['24', '27', '28'], 1],
    ['Quanto é 25% de 80?', ['20', '25', '40'], 0],
    ['Quanto é 3 × (4 + 2)?', ['12', '14', '18'], 2],
    ['Qual fração equivale a 1/2?', ['1/4', '2/4', '3/4'], 1],
    ['Quanto é 2,5 + 1,75?', ['4,25', '3,25', '4,75'], 0],
    ['Qual é a área de um retângulo de 5 m por 3 m?', ['8 m²', '16 m²', '15 m²'], 2],
  ],
  [
    ['Qual extensão costuma indicar um arquivo de texto simples?', ['.jpg', '.mp3', '.txt'], 2],
    ['Para que serve um navegador?', ['Acessar páginas da web', 'Armazenar energia elétrica', 'Medir a temperatura'], 0],
    ['Qual é a finalidade de um backup?', ['Diminuir a resolução da tela', 'Recuperar dados se os originais forem perdidos', 'Trocar o idioma do teclado'], 1],
    ['O que é um byte?', ['Uma unidade de tempo', 'Uma peça do monitor', 'Um conjunto de oito bits'], 2],
    ['Qual dispositivo normalmente é usado para digitar?', ['Teclado', 'Alto-falante', 'Monitor'], 0],
    ['Qual ferramenta pode ajudar a organizar dados em linhas e colunas?', ['Editor de áudio', 'Planilha eletrônica', 'Visualizador de fotos'], 1],
    ['O que uma atualização de software pode corrigir?', ['O tamanho físico do teclado', 'A posição da mesa', 'Erros e falhas de segurança do programa'], 2],
    ['O que significa Wi-Fi em situações comuns de uso?', ['Uma conexão de rede sem fio', 'Um formato de imagem', 'Um cabo de energia'], 0],
    ['Qual formato costuma ser usado para fotos?', ['.mp3', '.jpg', '.txt'], 1],
  ],
];

for (const [index, quiz] of quizzes.entries()) {
  quiz.questions = [
    { question: quiz.question, options: quiz.options, answer: quiz.answer },
    ...extraQuestions[index].map(([question, options, answer]) => ({ question, options, answer })),
  ];
}
