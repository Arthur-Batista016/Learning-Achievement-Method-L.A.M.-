import { api } from './app.js';

const status = document.querySelector('#professor-status');
const table = document.querySelector('#professor-list');
const controls = document.querySelector('#professor-pages');
const previous = document.querySelector('#anterior');
const next = document.querySelector('#proxima');
const number = new Intl.NumberFormat('pt-BR');
let page = 1;
let publisherReady = false;

async function load(target) {
  previous.disabled = next.disabled = true;
  status.textContent = 'Carregando alunos…';
  try {
    const response = await fetch('/api/professor/alunos?pagina=' + target);
    const result = await response.json();
    if (!response.ok) {
      if (response.status === 401) document.querySelector('#professor-login').hidden = false;
      throw new Error(result.erro);
    }
    page = target;
    table.querySelector('tbody').replaceChildren(...result.alunos.map(student => {
      const row = document.createElement('tr');
      for (const value of [student.id, student.nome, student.materias.join(', ') || 'Nenhuma ainda', number.format(student.xp) + ' XP']) {
        row.insertCell().textContent = value;
      }
      return row;
    }));
    status.textContent = result.alunos.length ? '' : 'Nenhum aluno encontrado.';
    table.hidden = !result.alunos.length;
    controls.hidden = page === 1 && !result.proxima;
    document.querySelector('#professor-pagina').textContent = 'Página ' + page;
    previous.disabled = page === 1;
    next.disabled = !result.proxima;
    if (!publisherReady) initializePublisher();
  } catch (error) {
    status.textContent = error.message || 'Não foi possível carregar os alunos.';
    table.hidden = controls.hidden = true;
  }
}

previous.addEventListener('click', () => load(page - 1));
next.addEventListener('click', () => load(page + 1));
load(1);


async function initializePublisher() {
  publisherReady = true;
  const section = document.querySelector('#lancar-jogo');
  const form = document.querySelector('#teacher-publish');
  const subjects = document.querySelector('#teacher-subject');
  const feedback = document.querySelector('#teacher-publish-status');
  const button = form.querySelector('button');
  button.disabled = true;
  section.hidden = false;
  try {
    const { materias } = await api('cursos');
    for (const subject of materias) subjects.add(new Option(subject.nome, subject.id));
    button.disabled = false;
  } catch (error) {
    feedback.textContent = error.message;
    return;
  }
  form.addEventListener('submit', async event => {
    event.preventDefault();
    button.disabled = true;
    feedback.textContent = '';
    const data = new FormData(form);
    try {
      const published = await api('professor/jogos', { materia:Number(data.get('materia')), formato:data.get('formato') });
      const preview = document.createElement('a');
      preview.href = 'jogo.html?jogo=' + encodeURIComponent(published.id);
      preview.textContent = 'Abrir jogo publicado';
      feedback.replaceChildren('Jogo publicado. ', preview);
    } catch (error) {
      feedback.textContent = error.message;
    } finally {
      button.disabled = false;
    }
  });
}
