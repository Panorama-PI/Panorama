
var database = require("../database/config");

function listarFeedbacks(idProdutor) {
    console.log("ACESSEI O FEEDBACK PRODUTOR MODEL - listarFeedbacks()");

    let sql = `
        SELECT
            a.id AS idAvaliacao,
            a.texto AS nota,
            a.criado_em AS dataAvaliacao,
            p.id AS idPublicacao,
            p.titulo,
            p.criado_em AS dataPublicacao,
            roteirista.nome AS roteirista,
            f.id AS idFeedback,
            f.texto AS textoFeedback,
            CASE
                WHEN f.id IS NOT NULL THEN 1
                ELSE NULL
            END AS status,
            f.criado_em AS dataFeedback
        FROM avaliacao AS a
        INNER JOIN publicacao AS p
            ON a.publicacao_id = p.id
        INNER JOIN usuario AS roteirista
            ON p.usuario_id = roteirista.id
        INNER JOIN usuario AS produtor
            ON a.autor_id = produtor.id
        LEFT JOIN feedback AS f
            ON f.publicacao_id = p.id
            AND f.autor_id = produtor.id
        WHERE a.autor_id = ?
          AND a.texto > 3
          AND produtor.perfil_id = 1
          AND roteirista.perfil_id = 2
          AND roteirista.id_empresa = produtor.id_empresa
        ORDER BY a.criado_em DESC;
    `;

    return database.executar(sql, [idProdutor]);
}

function buscarFeedback(idFeedback, idProdutor) {
    console.log("ACESSEI O FEEDBACK PRODUTOR MODEL - buscarFeedback()");

    let sql = `
        SELECT
            f.id,
            f.texto,
            1 AS status,
            f.publicacao_id AS idPublicacao,
            a.texto AS nota,
            p.titulo,
            roteirista.nome AS roteirista
        FROM feedback AS f
        INNER JOIN publicacao AS p
            ON f.publicacao_id = p.id
        INNER JOIN avaliacao AS a
            ON a.publicacao_id = p.id
            AND a.autor_id = f.autor_id
        INNER JOIN usuario AS roteirista
            ON p.usuario_id = roteirista.id
        INNER JOIN usuario AS produtor
            ON f.autor_id = produtor.id
        WHERE f.id = ?
          AND f.autor_id = ?
          AND a.texto > 3
          AND produtor.perfil_id = 1
          AND roteirista.perfil_id = 2
          AND roteirista.id_empresa = produtor.id_empresa;
    `;

    return database.executar(sql, [idFeedback, idProdutor]);
}

function listarPublicacoesDisponiveis(idProdutor) {
    console.log("ACESSEI O FEEDBACK PRODUTOR MODEL - listarPublicacoesDisponiveis()");

    let sql = `
        SELECT
            a.id AS idAvaliacao,
            a.texto AS nota,
            p.id AS idPublicacao,
            p.titulo,
            roteirista.nome AS roteirista
        FROM avaliacao AS a
        INNER JOIN publicacao AS p
            ON a.publicacao_id = p.id
        INNER JOIN usuario AS roteirista
            ON p.usuario_id = roteirista.id
        INNER JOIN usuario AS produtor
            ON a.autor_id = produtor.id
        LEFT JOIN feedback AS f
            ON f.publicacao_id = p.id
            AND f.autor_id = produtor.id
        WHERE a.autor_id = ?
          AND a.texto > 3
          AND f.id IS NULL
          AND produtor.perfil_id = 1
          AND roteirista.perfil_id = 2
          AND roteirista.id_empresa = produtor.id_empresa
        ORDER BY p.titulo;
    `;

    return database.executar(sql, [idProdutor]);
}

function cadastrarFeedback(idProdutor, idPublicacao, texto) {
    console.log("ACESSEI O FEEDBACK PRODUTOR MODEL - cadastrarFeedback()");

    let sql = `
        INSERT INTO feedback (
            texto,
            status,
            publicacao_id,
            autor_id
        )
        SELECT
            ?,
            CASE
                WHEN roteirista.notificacao = 1 THEN 2
                ELSE 1
            END,
            p.id,
            produtor.id
        FROM avaliacao AS a
        INNER JOIN publicacao AS p
            ON a.publicacao_id = p.id
        INNER JOIN usuario AS roteirista
            ON p.usuario_id = roteirista.id
        INNER JOIN usuario AS produtor
            ON a.autor_id = produtor.id
        WHERE produtor.id = ?
          AND p.id = ?
          AND a.texto > 3
          AND produtor.perfil_id = 1
          AND roteirista.perfil_id = 2
          AND roteirista.id_empresa = produtor.id_empresa
          AND NOT EXISTS (
              SELECT 1
              FROM feedback AS f
              WHERE f.publicacao_id = p.id
                AND f.autor_id = produtor.id
          );
    `;

    return database.executar(sql, [texto, idProdutor, idPublicacao]);
}

function editarFeedback(idFeedback, idProdutor, texto) {
    console.log("ACESSEI O FEEDBACK PRODUTOR MODEL - editarFeedback()");

    let sql = `
        UPDATE feedback AS f
        INNER JOIN publicacao AS p
            ON f.publicacao_id = p.id
        INNER JOIN avaliacao AS a
            ON a.publicacao_id = p.id
            AND a.autor_id = f.autor_id
        INNER JOIN usuario AS roteirista
            ON p.usuario_id = roteirista.id
        INNER JOIN usuario AS produtor
            ON f.autor_id = produtor.id
        SET
            f.texto = ?,
            f.status = CASE
                WHEN roteirista.notificacao = 1 THEN 3
                ELSE 1
            END
        WHERE f.id = ?
          AND f.autor_id = ?
          AND a.texto > 3
          AND produtor.perfil_id = 1
          AND roteirista.perfil_id = 2
          AND roteirista.id_empresa = produtor.id_empresa;
    `;

    return database.executar(sql, [texto, idFeedback, idProdutor])
        .then((resultado) => {
            if (resultado.affectedRows > 0) {
                return resultado;
            }

            let sqlVerificar = `
                SELECT f.id
                FROM feedback AS f
                INNER JOIN publicacao AS p
                    ON f.publicacao_id = p.id
                INNER JOIN avaliacao AS a
                    ON a.publicacao_id = p.id
                    AND a.autor_id = f.autor_id
                INNER JOIN usuario AS roteirista
                    ON p.usuario_id = roteirista.id
                INNER JOIN usuario AS produtor
                    ON f.autor_id = produtor.id
                WHERE f.id = ?
                  AND f.autor_id = ?
                  AND a.texto > 3
                  AND produtor.perfil_id = 1
                  AND roteirista.perfil_id = 2
                  AND roteirista.id_empresa = produtor.id_empresa;
            `;

            return database.executar(sqlVerificar, [
                idFeedback,
                idProdutor
            ]).then((registros) => {
                if (registros.length > 0) {
                    return {
                        affectedRows: 1,
                        unchanged: true
                    };
                }

                return resultado;
            });
        });
}

function excluirFeedback(idFeedback, idProdutor) {
    console.log("ACESSEI O FEEDBACK PRODUTOR MODEL - excluirFeedback()");

    let sql = `
        DELETE f
        FROM feedback AS f
        INNER JOIN publicacao AS p
            ON f.publicacao_id = p.id
        INNER JOIN avaliacao AS a
            ON a.publicacao_id = p.id
            AND a.autor_id = f.autor_id
        INNER JOIN usuario AS roteirista
            ON p.usuario_id = roteirista.id
        INNER JOIN usuario AS produtor
            ON f.autor_id = produtor.id
        WHERE f.id = ?
          AND f.autor_id = ?
          AND a.texto > 3
          AND produtor.perfil_id = 1
          AND roteirista.perfil_id = 2
          AND roteirista.id_empresa = produtor.id_empresa;
    `;

    return database.executar(sql, [idFeedback, idProdutor]);
}

module.exports = {
    listarFeedbacks,
    buscarFeedback,
    listarPublicacoesDisponiveis,
    cadastrarFeedback,
    editarFeedback,
    excluirFeedback
};