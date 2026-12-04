CREATE TABLE ESTUDO_MATERIA (
  id_usuario INTEGER NOT NULL REFERENCES USUARIO(id_usuario) ON DELETE CASCADE,
  id_materia INTEGER NOT NULL REFERENCES MATERIA(id_materia) ON DELETE CASCADE,
  iniciado_em INTEGER NOT NULL,
  PRIMARY KEY (id_usuario, id_materia)
);
--> statement-breakpoint
ALTER TABLE JOGO ADD COLUMN formato TEXT NOT NULL DEFAULT 'quiz' CHECK (formato IN ('quiz', 'verdadeiro-falso', 'associe'));
--> statement-breakpoint
ALTER TABLE JOGO ADD COLUMN publicado_por INTEGER REFERENCES USUARIO(id_usuario);
--> statement-breakpoint
CREATE UNIQUE INDEX uq_jogo_materia_formato ON JOGO (id_materia, formato) WHERE formato IN ('verdadeiro-falso', 'associe');
