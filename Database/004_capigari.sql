ALTER TABLE JOGO ADD COLUMN url_externa TEXT;
--> statement-breakpoint
INSERT INTO JOGO (id_materia,titulo,descricao,pontuacao_maxima,quiz,url_externa)
SELECT id_materia,'CapiGari','Recolha o lixo e ajude a cuidar do ambiente.',0,NULL,'https://lam-capigari.amiablefudge16.chatgpt.site/'
FROM MATERIA WHERE nome='ODS';
