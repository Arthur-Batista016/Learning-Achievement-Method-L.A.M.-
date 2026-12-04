CREATE TABLE USUARIO (id_usuario INTEGER PRIMARY KEY, nome TEXT NOT NULL, email TEXT NOT NULL UNIQUE, senha_hash TEXT NOT NULL, perfil TEXT NOT NULL DEFAULT 'ALUNO');
--> statement-breakpoint
CREATE TABLE SESSAO (token_hash TEXT PRIMARY KEY, id_usuario INTEGER NOT NULL REFERENCES USUARIO(id_usuario), expira_em INTEGER NOT NULL);
--> statement-breakpoint
CREATE TABLE MATERIA (id_materia INTEGER PRIMARY KEY, nome TEXT NOT NULL UNIQUE, descricao TEXT);
--> statement-breakpoint
CREATE TABLE JOGO (id_jogo INTEGER PRIMARY KEY, id_materia INTEGER NOT NULL REFERENCES MATERIA(id_materia), titulo TEXT NOT NULL, descricao TEXT, pontuacao_maxima INTEGER NOT NULL, quiz INTEGER, status_validacao TEXT NOT NULL DEFAULT 'APROVADO');
--> statement-breakpoint
CREATE TABLE TENTATIVA_JOGO (id_tentativa INTEGER PRIMARY KEY, id_usuario INTEGER NOT NULL REFERENCES USUARIO(id_usuario), id_jogo INTEGER NOT NULL REFERENCES JOGO(id_jogo), pontuacao_obtida INTEGER NOT NULL);
--> statement-breakpoint
CREATE INDEX ix_tentativa_ranking ON TENTATIVA_JOGO(id_jogo,id_usuario,pontuacao_obtida);
--> statement-breakpoint
CREATE VIEW RANKING_JOGO AS
SELECT t.id_jogo,t.id_usuario,u.nome,MAX(t.pontuacao_obtida) AS melhor_pontuacao,
RANK() OVER (PARTITION BY t.id_jogo ORDER BY MAX(t.pontuacao_obtida) DESC) AS posicao
FROM TENTATIVA_JOGO t JOIN USUARIO u USING(id_usuario) JOIN JOGO j USING(id_jogo)
WHERE j.status_validacao='APROVADO' GROUP BY t.id_jogo,t.id_usuario,u.nome;
