import { api, currentProfile } from './app.js';

const lessons = new Map([
  ['ODS', {
    intro: 'Aprenda como hábitos de consumo, descarte e economia de recursos se relacionam com os Objetivos de Desenvolvimento Sustentável.',
    topics: [
      ['Consumo responsável', 'Antes de comprar, avalie se o produto é necessário, quanto tempo deve durar e se pode ser reparado. Planeje as refeições e use primeiro os alimentos que já tem em casa.'],
      ['Reutilização e descarte', 'Reutilizar é dar um novo uso ao que ainda serve. Cascas de frutas podem virar composto orgânico. Pilhas usadas vão para pontos de coleta próprios.'],
      ['Água, energia e transporte', 'Feche a torneira quando não estiver usando a água, apague as luzes ao sair e, em trajetos curtos e seguros, considere ir a pé. A energia solar é uma fonte renovável.'],
    ],
  }],
  ['Línguas Estrangeiras', {
    intro: 'Estude expressões do dia a dia em inglês, o verbo to be e algumas palavras úteis.',
    topics: [
      ['Saudações e despedidas', 'Use “Good morning” para dizer “Bom dia”, “Thank you” para agradecer e “See you tomorrow” para dizer “Até amanhã”.'],
      ['O verbo to be', 'Use am com I, is com he, she e it, e are com you, we e they. Exemplos: “I am a student” e “She is from Brazil”.'],
      ['Vocabulário e perguntas', 'Book significa livro, water significa água e yellow significa amarelo. O plural de child é children. Para perguntar “Onde você mora?”, diga “Where do you live?”.'],
    ],
  }],
  ['Matemática', {
    intro: 'Revise operações básicas, frações, porcentagens e área antes de praticar.',
    topics: [
      ['Operações e prioridade', 'Resolva primeiro o que está entre parênteses. Em 4 × (2 + 3), some 2 + 3 e depois multiplique por 4. O resultado é 20.'],
      ['Frações, decimais e porcentagens', 'Frações equivalentes representam a mesma parte do todo. Por exemplo, 3/6 equivale a 1/2. Para calcular 25% de 60, multiplique 60 por 0,25 e obtenha 15. Ao somar decimais, alinhe as vírgulas.'],
      ['Área de retângulos', 'Multiplique o comprimento pela largura. Um retângulo de 4 m por 2 m tem 8 m² de área. A unidade é quadrada porque a medida cobre uma superfície.'],
    ],
  }],
  ['Tecnologia', {
    intro: 'Entenda como reconhecer formatos de arquivos, usar ferramentas digitais e proteger seus dados.',
    topics: [
      ['Arquivos e unidades', 'A extensão indica o formato habitual do arquivo: .txt para texto simples, .jpg para imagens e .mp3 para áudio. Um byte reúne oito bits, e o megabyte é usado para representar tamanhos maiores.'],
      ['Ferramentas e conectividade', 'O navegador abre páginas da web, o teclado serve para digitar e uma planilha organiza informações em linhas e colunas. O Wi-Fi permite conectar dispositivos a uma rede sem fio.'],
      ['Backup e atualizações', 'Um backup é uma cópia que ajuda a recuperar arquivos perdidos. Atualizações de software podem corrigir erros e falhas de segurança.'],
    ],
  }],
]);

const status = document.querySelector('#curso-status');

async function loadCourse() {
  const id = new URLSearchParams(location.search).get('materia');
  if (!/^[1-9][0-9]*$/.test(id ?? '')) {
    status.textContent = 'Escolha uma matéria no catálogo.';
    return;
  }
  const response = await fetch('/api/cursos');
  if (!response.ok) throw new Error();
  const { materias, jogos } = await response.json();
  const subject = materias.find(item => String(item.id) === id);
  if (!subject) {
    status.textContent = 'Matéria indisponível. Escolha outra no catálogo.';
    return;
  }
  const material = lessons.get(subject.nome);
  document.title = subject.nome + ' · L.A.M';
  document.querySelector('#curso-nome').textContent = subject.nome;
  document.querySelector('#curso-descricao').textContent = subject.descricao || material?.intro || '';
  const study = document.querySelector('#curso-aulas');
  if (material) {
    for (const [title, body] of material.topics) {
      const lesson = document.createElement('article');
      lesson.className = 'panel subject-lesson';
      const heading = document.createElement('h3');
      const text = document.createElement('p');
      heading.textContent = title;
      text.textContent = body;
      lesson.append(heading, text);
      study.append(lesson);
    }
  } else {
    study.textContent = 'O material de estudo desta matéria ainda não foi publicado.';
  }
  const practice = document.querySelector('#curso-jogos');
  for (const game of jogos.filter(item => String(item.id_materia) === id)) {
    const quiz = document.createElement('a');
    quiz.className = 'button primary';
    quiz.href = 'jogo.html?jogo=' + encodeURIComponent(game.id);
    quiz.textContent = game.titulo + (game.url_externa ? '' : ' · até ' + game.pontuacao_maxima + ' XP');
    practice.append(quiz);
  }
  if (!practice.children.length) practice.textContent = 'Ainda não há jogos disponíveis nesta matéria.';
  document.querySelector('#curso-conteudo').hidden = false;
  status.hidden = true;
  try {
    const user = await currentProfile;
    if (user?.perfil === 'ALUNO') await api('estudos/' + encodeURIComponent(id), {});
  } catch {
    status.hidden = false;
    status.textContent = 'Seu estudo não foi registrado agora. Você pode continuar lendo o material.';
  }
}

loadCourse().catch(() => {
  status.textContent = 'Não foi possível carregar a matéria. Atualize a página para tentar novamente.';
});
