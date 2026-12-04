import { formats, gameContent } from './game-formats.js';
import { assets } from './assets.js';
import { quizzes } from './questions.js';

const encoder = new TextEncoder();
const day = 86400;
const ownerEmailHash = '2794705ecc6d40d20a024231c7a3e5ab57ef8bb4af463c92eb899f1a86f35238';
const hex = bytes => Array.from(bytes, n => n.toString(16).padStart(2, '0')).join('');
const token = length => hex(crypto.getRandomValues(new Uint8Array(length)));
const now = () => Math.floor(Date.now() / 1000);
const digest = async value => hex(new Uint8Array(await crypto.subtle.digest('SHA-256', encoder.encode(value))));

class Invalid extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
const json = (data, status = 200, cookie) => Response.json(data, {
  status,
  headers: { 'Cache-Control': 'no-store', ...(cookie ? { 'Set-Cookie': cookie } : {}) },
});

async function passwordHash(password, salt) {
  const key = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: encoder.encode(salt), iterations: 100000, hash: 'SHA-256' }, key, 256);
  return hex(new Uint8Array(bits));
}
async function payload(request) {
  if (!/^application\/json(?:;|$)/i.test(request.headers.get('content-type') || '')) throw new Invalid(415, 'Formato inválido.');
  const raw = await request.text();
  if (raw.length > 4096) throw new Invalid(413, 'Pedido muito longo.');
  try {
    const data = JSON.parse(raw);
    if (data && typeof data === 'object' && !Array.isArray(data)) return data;
  } catch {}
  throw new Invalid(400, 'Pedido inválido.');
}
function cookie(value, age) {
  return `lam_web=${value}; Path=/; Max-Age=${age}; HttpOnly; Secure; SameSite=Lax`;
}

async function sessionKey(request) {
  const session = request.headers.get('Cookie')?.match(/(?:^|;\s*)lam_web=([a-f0-9]{64})(?:;|$)/)?.[1];
  return session ? digest(session) : null;
}

async function currentProfile(db, sessionHash) {
  if (!sessionHash) return null;
  return db.prepare(`
    SELECT u.id_usuario AS id,u.nome,u.email,u.perfil,
    COALESCE((SELECT SUM(r.melhor_pontuacao) FROM RANKING_JOGO r WHERE r.id_usuario=u.id_usuario),0) AS xp
    FROM SESSAO s JOIN USUARIO u USING (id_usuario) WHERE s.token_hash=? AND s.expira_em>?`)
    .bind(sessionHash,now()).first();
}

async function api(request, db, url) {
  const sql = (query, ...values) => db.prepare(query).bind(...values);
  const all = async (...args) => (await sql(...args).all()).results;
  const first = (...args) => sql(...args).first();
  const run = (...args) => sql(...args).run();
  const path = url.pathname;
  const sessionHash = await sessionKey(request);
  const profile = () => currentProfile(db, sessionHash);
  const get = request.method === 'GET';
  const post = request.method === 'POST';
  if (post && request.headers.has('Origin') && request.headers.get('Origin') !== url.origin) throw new Invalid(403, 'Origem inválida.');
  if (post && (path === '/api/cadastro' || path === '/api/login')) {
    const data = await payload(request);
    const email = typeof data.email === 'string' ? data.email.trim().toLowerCase() : '';
    const password = data.senha;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254 || typeof password !== 'string' || password.length < 8 || password.length > 128) {
      throw new Invalid(400, 'Informe um e-mail válido e uma senha de 8 a 128 caracteres.');
    }
    const register = path === '/api/cadastro';
    let user = await first('SELECT id_usuario,senha_hash,perfil FROM USUARIO WHERE email=?',email);
    if (register) {
      const name = typeof data.nome === 'string' ? data.nome.trim() : '';
      if (!name || name.length > 150 || password !== data.confirmacao) throw new Invalid(400, 'Informe seu nome e confirme a mesma senha.');
      if (user) throw new Invalid(409, 'Já existe uma conta com esse e-mail.');
      const salt = token(16);
      const hash = await passwordHash(password, salt);
      user = await first('INSERT INTO USUARIO (nome,email,senha_hash) VALUES (?,?,?) ON CONFLICT(email) DO NOTHING RETURNING id_usuario',name,email,salt+':'+hash);
      if (!user) throw new Invalid(409, 'Já existe uma conta com esse e-mail.');
    } else {
      const [salt, hash] = user?.senha_hash.split(':') || [];
      const entered = await passwordHash(password, salt || '00000000000000000000000000000000');
      const mismatch = Array.from(entered).reduce((sum, char, index) => sum | (char.charCodeAt(0) ^ (hash?.charCodeAt(index) || 0)), 0);
      if (!user || mismatch) throw new Invalid(401, 'E-mail ou senha inválidos.');
      if (data.acesso === 'aluno' && user.perfil !== 'ALUNO') {
        throw new Invalid(403, 'Esta conta é de professor. Use o e-mail e a senha da conta de aluno.');
      }
    }
    const newToken = token(32);
    if (sessionHash) await run('DELETE FROM SESSAO WHERE token_hash=?',sessionHash);
    await run('INSERT INTO SESSAO VALUES (?,?,?)',await digest(newToken),user.id_usuario,now()+7*day);
    return json({ok:true},register ? 201 : 200,cookie(newToken,7*day));
  }
  if (post && path === '/api/sair') {
    if (sessionHash) await run('DELETE FROM SESSAO WHERE token_hash=?',sessionHash);
    return json({ok:true},200,cookie('',0));
  }
  if (get && path === '/api/perfil') return json(await profile());
  const requireTeacher = async () => {
    const user = await profile();
    if (!user) throw new Invalid(401, 'Entre na sua conta de professor.');
    if (user.perfil !== 'ADMIN') throw new Invalid(403, 'Esta área é exclusiva para professores.');
    return user;
  };
  if (post && path === '/api/professor/jogos') {
    const teacher = await requireTeacher();
    const { materia, formato } = await payload(request);
    const model = formats.get(formato);
    if (!model || !Number.isSafeInteger(materia) || materia < 1) throw new Invalid(400, 'Selecione uma matéria e um formato.');
    const subject = await first('SELECT nome FROM MATERIA WHERE id_materia=?', materia);
    const quiz = quizzes.findIndex(item => item.subject === subject?.nome);
    if (quiz < 0) throw new Invalid(400, 'Esta matéria ainda não possui material para esse jogo.');
    const created = await first(`
      INSERT INTO JOGO (id_materia,titulo,descricao,pontuacao_maxima,quiz,formato,publicado_por)
      VALUES (?,?,?,100,?,?,?) ON CONFLICT DO NOTHING RETURNING id_jogo AS id`,
      materia, model.title + ' — ' + subject.nome, model.description, quiz, formato, teacher.id);
    if (!created) throw new Invalid(409, 'Esse formato já foi publicado para a matéria.');
    return json(created,201);
  }

  const studyRoute = path.match(/^\/api\/estudos\/([1-9][0-9]{0,9})$/);
  if (post && studyRoute) {
    const user = await profile();
    if (!user) throw new Invalid(401,'Entre na sua conta para registrar estudos.');
    if (user.perfil !== 'ALUNO') throw new Invalid(403,'Apenas alunos registram estudos.');
    const materia = Number(studyRoute[1]);
    const subject = await first('SELECT id_materia FROM MATERIA WHERE id_materia=?',materia);
    if (!subject) throw new Invalid(404,'Matéria indisponível.');
    await run('INSERT INTO ESTUDO_MATERIA VALUES (?,?,?) ON CONFLICT DO NOTHING',user.id,materia,now());
    return json({ok:true});
  }

  if (get && path === '/api/professor/alunos') {
    await requireTeacher();
    const page = Number(url.searchParams.get('pagina') ?? 1);
    if (!Number.isInteger(page) || page < 1 || page > 1000000) throw new Invalid(400, 'Página inválida.');
    const limit = 50;
    const rows = await all(`
      SELECT u.id_usuario AS id, u.nome,
        COALESCE(SUM(r.melhor_pontuacao), 0) AS xp,
        (SELECT json_group_array(m.nome) FROM MATERIA m WHERE m.id_materia IN (
          SELECT e.id_materia FROM ESTUDO_MATERIA e WHERE e.id_usuario=u.id_usuario
          UNION
          SELECT j.id_materia FROM RANKING_JOGO r2 JOIN JOGO j USING (id_jogo) WHERE r2.id_usuario=u.id_usuario
        )) AS materias
      FROM USUARIO u
      LEFT JOIN RANKING_JOGO r ON r.id_usuario=u.id_usuario
      WHERE u.perfil='ALUNO'
      GROUP BY u.id_usuario,u.nome
      ORDER BY u.id_usuario LIMIT ? OFFSET ?`, limit+1,(page-1)*limit);
    return json({
      alunos: rows.slice(0,limit).map(row => ({ ...row, materias: JSON.parse(row.materias) })),
      proxima: rows.length > limit,
    });
  }

  if (get && path === '/api/cursos') {
    const [materias,jogos] = await Promise.all([
      all('SELECT id_materia AS id,nome,descricao FROM MATERIA ORDER BY nome'),
      all(`SELECT j.id_jogo AS id,j.titulo,j.descricao,j.pontuacao_maxima,j.formato,j.url_externa,m.id_materia,m.nome AS materia
           FROM JOGO j JOIN MATERIA m USING(id_materia) WHERE j.status_validacao='APROVADO' ORDER BY m.nome,j.titulo`),
    ]);
    return json({materias,jogos});
  }
  if (get && path === '/api/ranking/painel') {
    const id = url.searchParams.get('jogo');
    if (id && !/^[1-9][0-9]{0,9}$/.test(id)) throw new Invalid(400, 'Jogo inválido.');
    const filter = id ? Number(id) : null;
    const user = await profile();
    const rows = await all(`
      WITH totals AS (
        SELECT r.id_usuario,r.nome,SUM(r.melhor_pontuacao) AS xp
        FROM RANKING_JOGO r JOIN USUARIO u USING(id_usuario)
        WHERE u.perfil='ALUNO' AND (? IS NULL OR r.id_jogo=?)
        GROUP BY r.id_usuario,r.nome
      ), ranked AS (
        SELECT id_usuario,nome,xp,RANK() OVER (ORDER BY xp DESC) AS posicao FROM totals
      ), top AS (
        SELECT * FROM ranked ORDER BY posicao,nome,id_usuario LIMIT 10
      )
      SELECT *,1 AS top FROM top
      UNION ALL
      SELECT *,0 AS top FROM ranked WHERE id_usuario=? AND id_usuario NOT IN (SELECT id_usuario FROM top)
      ORDER BY top DESC,posicao,nome,id_usuario`, filter,filter,user?.id ?? null);
    const position = rows.find(row => row.id_usuario === user?.id);
    return json({
      top: rows.filter(row => row.top === 1).map(({ nome,xp,posicao }) => ({ nome,xp,posicao })),
      aluno: user ? { nome:user.nome,xp:position?.xp ?? (id ? 0 : user.xp),posicao:position?.posicao ?? null } : null,
    });
  }
  if (get && path === '/api/ranking') {
    const id = url.searchParams.get('jogo');
    if (id && !/^[1-9][0-9]{0,9}$/.test(id)) throw new Invalid(400, 'Jogo inválido.');
    const filter = id ? Number(id) : null;
    return json(await all(`SELECT r.posicao,r.nome,j.titulo AS jogo,r.melhor_pontuacao AS xp FROM RANKING_JOGO r
      JOIN JOGO j USING(id_jogo) WHERE (? IS NULL OR r.id_jogo=?) ORDER BY j.titulo,r.posicao,r.nome,r.id_usuario LIMIT 200`,filter,filter));
  }
  const match = path.match(/^\/api\/jogos\/([1-9][0-9]{0,9})(\/tentativas)?$/);
  if (match && ((get && !match[2]) || (post && match[2]))) {
    const game = await first("SELECT id_jogo AS id,titulo,descricao,pontuacao_maxima,quiz,formato,url_externa FROM JOGO WHERE id_jogo=? AND status_validacao='APROVADO'",Number(match[1]));
    if (!game) throw new Invalid(404,'Jogo indisponível.');
    const quiz = gameContent(game, quizzes);
    if (get) return json({...game,quiz:quiz ? {pergunta:quiz.questions[0].question,opcoes:quiz.questions[0].options,perguntas:quiz.questions.map(({question,options}) => ({pergunta:question,opcoes:options}))} : null});
    const user = await profile();
    if (!user) throw new Invalid(401,'Entre na sua conta para registrar XP.');
    if (!quiz) throw new Invalid(409,'Este jogo ainda precisa de integração para registrar partidas.');
    const answers = (await payload(request)).respostas;
    if (!Array.isArray(answers) || answers.length !== quiz.questions.length ||
        answers.some((answer,index) => !Number.isInteger(answer) || answer < 0 || answer >= quiz.questions[index].options.length)) {
      throw new Invalid(400,'Responda a todas as questões antes de concluir.');
    }
    if (game.formato === 'associe' && new Set(answers).size !== answers.length) throw new Invalid(400, 'Escolha cada opção apenas uma vez.');
    const acertos = quiz.questions.filter((question,index) => question.answer === answers[index]).length;
    const pontuacao = Math.floor(game.pontuacao_maxima * acertos / quiz.questions.length);
    await run('INSERT INTO TENTATIVA_JOGO (id_usuario,id_jogo,pontuacao_obtida) VALUES (?,?,?)',user.id,game.id,pontuacao);
    return json({pontuacao,acertos,total:quiz.questions.length,xpTotal:(await profile()).xp},201);
  }
  throw new Invalid(404,'Página indisponível.');
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    try {
      if (url.pathname.startsWith('/api/')) return await api(request,env.DB,url);
      const asset = assets[url.pathname];
      if (!asset || !['GET','HEAD'].includes(request.method)) return new Response('Página indisponível.',{status:404});
      const restricted = asset[2] === true;
      if (restricted) {
        const siteEmail = request.headers.get('oai-authenticated-user-email')?.trim().toLowerCase();
        if (!siteEmail || await digest(siteEmail) !== ownerEmailHash) return new Response('Acesso exclusivo do proprietário do site.', {
          status: 403,
          headers: { 'Cache-Control': 'no-store' },
        });
      }
      return new Response(request.method === 'HEAD' ? null : asset[2] ? Uint8Array.from(atob(asset[1]), char => char.charCodeAt(0)) : asset[1], { headers: {
        'Content-Type': asset[0],
        ...(restricted ? { 'Cache-Control': 'private, no-store' } : {}),
        'X-Content-Type-Options':'nosniff',
        'Content-Security-Policy':"default-src 'self'; object-src 'none'; base-uri 'none'; form-action 'self'; frame-src https://lam-capigari.amiablefudge16.chatgpt.site",
      }});
    } catch (error) {
      if (!error.status) console.error(error.message);
      return json({erro:error.status ? error.message : 'O serviço não conseguiu concluir o pedido.'},error.status || 500);
    }
  },
};
