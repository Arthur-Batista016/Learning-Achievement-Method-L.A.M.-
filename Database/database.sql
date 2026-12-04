SET NAMES utf8mb4;

CREATE DATABASE IF NOT EXISTS jogos_educacionais
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_0900_ai_ci;

USE jogos_educacionais;

CREATE TABLE USUARIO (
    id_usuario INT UNSIGNED NOT NULL AUTO_INCREMENT,
    nome VARCHAR(150) NOT NULL,
    email VARCHAR(254) NOT NULL,
    senha_hash VARCHAR(255) NOT NULL,
    perfil ENUM('ALUNO', 'ADMIN') NOT NULL DEFAULT 'ALUNO',
    PRIMARY KEY (id_usuario),
    CONSTRAINT uq_usuario_email UNIQUE (email)
) ENGINE = InnoDB;

CREATE TABLE MATERIA (
    id_materia INT UNSIGNED NOT NULL AUTO_INCREMENT,
    nome VARCHAR(100) NOT NULL,
    descricao VARCHAR(255) NULL,
    PRIMARY KEY (id_materia),
    CONSTRAINT uq_materia_nome UNIQUE (nome)
) ENGINE = InnoDB;

CREATE TABLE JOGO (
    id_jogo INT UNSIGNED NOT NULL AUTO_INCREMENT,
    enviado_por INT UNSIGNED NOT NULL,
    id_materia INT UNSIGNED NOT NULL,
    titulo VARCHAR(120) NOT NULL,
    descricao VARCHAR(255) NULL,
    pontuacao_maxima INT UNSIGNED NOT NULL,
    arquivo_zip VARCHAR(512) NOT NULL,
    enviado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    status_validacao ENUM('PENDENTE', 'APROVADO', 'REJEITADO')
        NOT NULL DEFAULT 'PENDENTE',
    validado_por INT UNSIGNED NULL,
    validado_em TIMESTAMP NULL,
    PRIMARY KEY (id_jogo),
    CONSTRAINT fk_jogo_envio FOREIGN KEY (enviado_por) REFERENCES USUARIO (id_usuario),
    CONSTRAINT fk_jogo_materia FOREIGN KEY (id_materia) REFERENCES MATERIA (id_materia),
    CONSTRAINT fk_jogo_validacao FOREIGN KEY (validado_por) REFERENCES USUARIO (id_usuario),
    CONSTRAINT ck_jogo_validacao CHECK (
        (
            status_validacao = 'PENDENTE'
            AND validado_por IS NULL
            AND validado_em IS NULL
        )
        OR (
            status_validacao IN ('APROVADO', 'REJEITADO')
            AND validado_por IS NOT NULL
            AND validado_em IS NOT NULL
        )
    )
) ENGINE = InnoDB;

CREATE TABLE TENTATIVA_JOGO (
    id_tentativa INT UNSIGNED NOT NULL AUTO_INCREMENT,
    id_usuario INT UNSIGNED NOT NULL,
    id_jogo INT UNSIGNED NOT NULL,
    pontuacao_obtida INT UNSIGNED NOT NULL,
    id_partida CHAR(32) CHARACTER SET ascii COLLATE ascii_bin NULL,
    PRIMARY KEY (id_tentativa),
    CONSTRAINT uq_tentativa_partida UNIQUE (id_partida),
    KEY ix_tentativa_ranking (id_jogo, id_usuario, pontuacao_obtida),
    CONSTRAINT fk_tentativa_usuario FOREIGN KEY (id_usuario) REFERENCES USUARIO (id_usuario),
    CONSTRAINT fk_tentativa_jogo FOREIGN KEY (id_jogo) REFERENCES JOGO (id_jogo)
) ENGINE = InnoDB;

INSERT INTO MATERIA (nome)
VALUES ('ODS'), ('Línguas Estrangeiras'), ('Matemática'), ('Tecnologia');

CREATE VIEW RANKING_JOGO AS
SELECT
    melhores.id_jogo,
    melhores.id_usuario,
    usuario.nome,
    melhores.melhor_pontuacao,
    RANK() OVER (
        PARTITION BY melhores.id_jogo
        ORDER BY melhores.melhor_pontuacao DESC
    ) AS posicao
FROM (
    SELECT
        tentativa.id_jogo,
        tentativa.id_usuario,
        MAX(tentativa.pontuacao_obtida) AS melhor_pontuacao
    FROM TENTATIVA_JOGO AS tentativa
    INNER JOIN JOGO AS jogo ON jogo.id_jogo = tentativa.id_jogo
    WHERE jogo.status_validacao = 'APROVADO'
    GROUP BY tentativa.id_jogo, tentativa.id_usuario
) AS melhores
INNER JOIN USUARIO AS usuario ON usuario.id_usuario = melhores.id_usuario;
