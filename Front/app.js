const select = selector => document.querySelector(selector);
const number = new Intl.NumberFormat('pt-BR');
const xp = value => number.format(value) + ' XP';

function element(tag, text, classes) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (classes) node.className = classes;
  return node;
}

function link(text, href, classes) {
  const node = element('a', text, classes);
  node.href = href;
  return node;
}

export async function api(path, data) {
  const options = data === undefined ? {} : {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  };
  const response = await fetch('/api/' + path, options);
  if (!(response.headers.get('Content-Type') || '').includes('application/json')) {
    throw new Error(response.status === 401 || response.status === 403
      ? 'A sessão do site expirou. Reabra a página e entre com o ChatGPT novamente.'
      : 'O serviço está temporariamente indisponível. Tente novamente.');
  }
  const result = await response.json();
  if (!response.ok) throw new Error(result.erro);
  return result;
}

export const currentProfile = api('perfil');

function updateHeader(user) {
  for (const link of document.querySelectorAll('[data-header-guest]')) link.hidden = Boolean(user);
  const avatar = select('[data-header-profile]');
  if (avatar) avatar.hidden = !user;
  const teacher = select('[data-teacher-nav]');
  if (teacher) teacher.hidden = user?.perfil !== 'ADMIN';
}

currentProfile.then(updateHeader).catch(() => updateHeader(null));
window.addEventListener('pageshow', event => {
  if (event.persisted) api('perfil').then(updateHeader).catch(() => updateHeader(null));
});

async function account() {
  const form = select('.auth-form');
  const feedback = select('#auth-message');
  const studentTest = form.dataset.account === 'login' && new URLSearchParams(location.search).get('teste') === 'aluno';
  if (studentTest) {
    select('#login-title').textContent = 'Entrar como aluno de teste';
    select('#email').value = 'aluno.c293c7@lam.test';
    select('#student-login a').href = 'login.html';
    select('#student-login a').textContent = 'Entrar com outra conta';
  }

  form.addEventListener('submit', async event => {
    event.preventDefault();
    const button = form.querySelector('button');
    button.disabled = true;
    feedback.textContent = '';
    const data = Object.fromEntries([...form.querySelectorAll('input')].map(input => [input.id, input.value]));
    if (studentTest) data.acesso = 'aluno';
    try {
      await api(form.dataset.account, data);
      location.assign('perfil.html');
    } catch (error) {
      feedback.textContent = error.message;
      button.disabled = false;
    }
  });
  form.querySelector('button').disabled = false;
}

function renderProfile(user) {
  if (!user) {
    select('#perfil-dados').replaceChildren(link('Entre para ver seu perfil e XP', 'login.html'));
    return;
  }
  const list = element('dl');
  for (const [label, value] of [['ID', user.id], ['Nome', user.nome], ['E-mail', user.email], ['Perfil', user.perfil], ['XP total', xp(user.xp)]]) {
    const row = element('div');
    row.append(element('dt', label), element('dd', value));
    list.append(row);
  }
  const logout = element('button', 'Sair', 'button outline');
  logout.addEventListener('click', async () => {
    try {
      await api('sair', {});
      location.assign('login.html');
    } catch (error) {
      select('#app-status').textContent = error.message;
    }
  });
  select('#perfil-dados').replaceChildren(list, logout);
}

async function courses() {
  const { materias, jogos } = await api('cursos');
  const grid = select('.course-grid');
  grid.replaceChildren();
  const template = select('#course-card');
  for (const subject of materias) {
    const card = template.content.firstElementChild.cloneNode(true);
    card.querySelector('h2').textContent = subject.nome;
    card.querySelector('.course-description').textContent = subject.descricao || '';
    const list = card.querySelector('.course-games');
    for (const game of jogos.filter(game => game.id_materia === subject.id)) {
      const entry = link(game.titulo + (game.url_externa ? '' : ' · até ' + xp(game.pontuacao_maxima)), 'jogo.html?jogo=' + game.id, 'lesson');
      list.append(entry);
    }
    if (!list.children.length) list.append(element('p', 'Nenhum jogo aprovado nesta matéria.'));
    card.append(link('Estudar matéria', 'curso.html?materia=' + encodeURIComponent(subject.id), 'button primary course-study-link'));
    grid.append(card);
  }
  if (!materias.length) grid.append(element('p', 'Nenhuma matéria disponível.'));
}

async function ranking() {
  const { jogos } = await api('cursos');
  const filter = select('#ranking-jogo');
  const sample = [
    { posicao: 1, nome: 'Ana Silva', xp: 100 },
    { posicao: 2, nome: 'Bruno Lima', xp: 80 },
    { posicao: 3, nome: 'Carla Souza', xp: 60 },
  ];
  for (const game of jogos.filter(item => !item.url_externa)) {
    const option = element('option', game.titulo);
    option.value = game.id;
    filter.append(option);
  }
  let request = 0;
  async function refresh() {
    const sequence = ++request;
    const game = filter.value;
    const { top, aluno } = await api('ranking/painel' + (game ? '?jogo=' + encodeURIComponent(game) : ''));
    if (sequence !== request) return;
    const list = select('tbody');
    list.replaceChildren();
    for (const row of top.length ? top : sample) {
      const tr = element('tr');
      for (const value of ['#' + row.posicao, row.nome, xp(row.xp)]) tr.append(element('td', value));
      list.append(tr);
    }
    select('#ranking-context').textContent = top.length
      ? (game ? 'Melhor pontuação de cada aluno neste jogo.' : 'Soma das melhores pontuações de cada aluno em todos os jogos.')
      : 'Pódio de exemplo. As primeiras pontuações reais aparecerão aqui após as partidas.';
    const personal = select('#ranking-personal');
    if (aluno) {
      const position = aluno.posicao ? '#' + aluno.posicao : 'Sem posição ainda';
      personal.replaceChildren(element('p', aluno.nome + ' · ' + xp(aluno.xp) + ' · ' + position));
      if (!aluno.posicao) personal.append(link('Jogar um quiz', 'cursos.html', 'button outline'));
    } else {
      personal.replaceChildren(link('Entre para ver seu XP e sua posição', 'login.html', 'button outline'));
    }
    select('#app-status').textContent = '';
  }
  filter.addEventListener('change', () => refresh().catch(report));
  await refresh();
}

function addFullscreen(player, button) {
  const expanded = () => document.fullscreenElement === player || player.classList.contains('game-expanded');
  const update = () => {
    button.textContent = expanded() ? 'Sair da tela cheia' : 'Tela cheia';
    button.setAttribute('aria-pressed', String(expanded()));
  };
  const fallback = active => {
    player.classList.toggle('game-expanded', active);
    document.body.classList.toggle('game-expanded-page', active);
    update();
  };

  button.addEventListener('click', async () => {
    if (document.fullscreenElement === player) {
      await document.exitFullscreen();
    } else if (expanded()) {
      fallback(false);
    } else {
      try {
        if (!document.fullscreenEnabled || !player.requestFullscreen) {
          fallback(true);
          return;
        }
        await player.requestFullscreen();
      } catch {
        fallback(true);
      }
    }
  });

  document.addEventListener('fullscreenchange', update);
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && player.classList.contains('game-expanded')) fallback(false);
  });
  update();
}

async function play() {
  const id = new URLSearchParams(location.search).get('jogo');
  const screen = select('.game-screen');
  if (!id || !/^[1-9][0-9]{0,9}$/.test(id)) {
    screen.append(link('Escolher um jogo', 'cursos.html', 'button'));
    return;
  }
  const [game, user] = await Promise.all([api('jogos/' + id), currentProfile]);
  select('.game-heading h1').textContent = game.titulo;
  select('.game-heading p').textContent = game.descricao || '';
  select('.game-progress span').textContent = user ? xp(user.xp) : '0 XP';
  screen.replaceChildren();
  if (game.url_externa) {
    select('.game-progress').hidden = true;
    screen.classList.add('external-game');
    const frame = element('iframe');
    frame.src = game.url_externa;
    frame.title = game.titulo;
    frame.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-pointer-lock');
    frame.setAttribute('allow', 'fullscreen');
    frame.referrerPolicy = 'no-referrer';
    const player = element('div', undefined, 'external-player');
    const controls = element('div', undefined, 'external-player-controls');
    const fullscreen = element('button', 'Tela cheia', 'button outline');
    fullscreen.type = 'button';
    controls.append(fullscreen);
    player.append(controls, frame);
    addFullscreen(player, fullscreen);
    screen.append(player, element('p', 'Esta atividade não registra XP no L.A.M.'));
    return;
  }
  if (!game.quiz) {
    screen.append(element('p', 'Este jogo ainda precisa de integração para iniciar uma partida.'));
    return;
  }
  screen.classList.add('quiz-screen');
  const form = element('form', undefined, 'quiz-form panel');
  const questions = game.quiz.perguntas;
  const matching = game.formato === 'associe';
  const answers = [];
  const step = element('p');
  const fields = element('fieldset');
  const button = element('button', 'Próxima questão', 'button');
  button.type = 'submit';
  const feedback = element('p');
  feedback.setAttribute('role', 'status');
  form.append(step, fields, user ? button : link('Entre para responder e registrar seu XP', 'login.html', 'button'), feedback);
  screen.append(form);
  let current = 0;
  const progress = select('.game-progress progress');

  function renderQuestion(focus = false) {
    const item = questions[current];
    step.textContent = 'Questão ' + (current + 1) + ' de ' + questions.length;
    const legend = element('legend', item.pergunta);
    legend.tabIndex = -1;
    fields.replaceChildren(legend);
    for (const [index, option] of item.opcoes.entries()) {
      const label = element('label');
      const radio = element('input');
      radio.type = 'radio';
      radio.name = 'resposta';
      radio.value = index;
      radio.required = true;
      radio.checked = answers[current] === index;
      label.append(radio, document.createTextNode(option));
      fields.append(label);
    }
    button.textContent = current === questions.length - 1 ? 'Concluir quiz' : 'Próxima questão';
    if (focus) legend.focus();
  }
  function renderPairs() {
    step.textContent = 'Escolha uma resposta diferente para cada item.';
    fields.append(element('legend', 'Relacione os pares'));
    for (const [index, item] of questions.entries()) {
      const label = element('label', item.pergunta, 'game-pair');
      const choice = element('select');
      choice.name = 'par-' + index;
      choice.required = true;
      const placeholder = element('option', 'Selecione uma opção');
      placeholder.value = '';
      choice.append(placeholder);
      for (const [key, text] of item.opcoes.entries()) {
        const option = element('option', text);
        option.value = key;
        choice.append(option);
      }
      label.append(choice);
      fields.append(label);
    }
    button.textContent = 'Concluir associação';
  }

  if (matching) renderPairs();
  else renderQuestion();

  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (!user || button.disabled) return;
    const data = new FormData(form);
    if (matching) {
      const choices = questions.map((_, index) => data.get('par-' + index));
      if (choices.some(choice => choice === null || choice === '')) return;
      if (new Set(choices).size !== choices.length) {
        feedback.textContent = 'Escolha cada opção apenas uma vez.';
        return;
      }
      answers.splice(0, answers.length, ...choices.map(Number));
    } else {
      const answer = data.get('resposta');
      if (answer === null) return;
      answers[current] = Number(answer);
      if (current < questions.length - 1) {
        current += 1;
        progress.value = 100 * current / questions.length;
        renderQuestion(true);
        return;
      }
    }
    button.disabled = true;
    feedback.textContent = '';
    try {
      const result = await api('jogos/' + id + '/tentativas', { respostas: answers });
      step.textContent = 'Jogo concluído';
      fields.remove();
      button.remove();
      feedback.textContent = result.acertos + ' de ' + result.total + ' acertos · ' + xp(result.pontuacao) + ' nesta partida.';
      form.append(link('Ver minha posição', 'ranking.html', 'button outline'));
      select('.game-progress span').textContent = xp(result.xpTotal);
      progress.value = 100;
    } catch (error) {
      feedback.textContent = error.message;
      button.disabled = false;
    }
  });
}

function report(error) {
  const status = select('#app-status');
  if (status) status.textContent = error.message || 'Não foi possível carregar os dados.';
}

if (select('.auth-form')) account();
if (select('.course-grid')) courses().catch(report);
if (select('#perfil-dados')) currentProfile.then(renderProfile).catch(report);
if (select('#ranking-jogo')) ranking().catch(report);
if (select('.game-screen')) play().catch(report);
