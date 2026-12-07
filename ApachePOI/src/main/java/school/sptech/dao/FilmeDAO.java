package school.sptech.dao;

import school.sptech.config.Conexao;
import school.sptech.model.Filme;
import school.sptech.model.AtorPersonagem;

import java.sql.*;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;

public class FilmeDAO {

    // quantas palavras mais frequentes serão gravadas por gênero
    private static final int QTD_PALAVRAS_POR_GENERO = 10;

    private static final String SQL_PALAVRA =
            "INSERT IGNORE INTO genero_palavra (nome, id_genero, quantidade) SELECT ?, id, ? FROM genero WHERE nome = ?";

    // Regrava somente genero_palavra (não mexe em filmes, usuários etc.)
    public void atualizarPalavras(List<Filme> filmes) throws SQLException {
        if (filmes.isEmpty()) {
            throw new IllegalArgumentException("Nenhum filme lido: nada foi alterado.");
        }

        try (Connection conn = Conexao.Conexao()) {
            conn.setAutoCommit(false);

            try (Statement apagar = conn.createStatement();
                 PreparedStatement stmtPalavra = conn.prepareStatement(SQL_PALAVRA)) {
                apagar.executeUpdate("DELETE FROM genero_palavra");
                gravarPalavrasMaisFrequentes(stmtPalavra, filmes);
                conn.commit();
            } catch (SQLException | RuntimeException e) {
                conn.rollback();
                throw e;
            }
        }
    }

    public void salvarFilmes(List<Filme> filmes) {
        String sqlFilme = "INSERT INTO filme (nome, data_lancamento, score, titulo_original, status_filme, idioma_original, orcamento, receita, id_pais) VALUES (?, ?, ?, ?, ?, ?, ?, ?, (SELECT id FROM pais WHERE nome = ?))";
        String sqlPaisCadastro = "INSERT IGNORE INTO pais (nome) VALUES (?)";
        String sqlGeneroCadastro = "INSERT IGNORE INTO genero (nome) VALUES (?)";
        String sqlGenero = "INSERT INTO filme_genero (id_filme, id_genero) SELECT ?, id FROM genero WHERE nome = ?";
        String sqlPalavra = SQL_PALAVRA;
        String sqlAtor = "INSERT IGNORE INTO ator (nome) VALUES (?)";
        String sqlFilmeAtor = "INSERT INTO filme_ator (id_filme, id_ator, personagem) SELECT ?, id, ? FROM ator WHERE nome = ?";

        try (Connection conn = Conexao.Conexao();
             PreparedStatement stmtFilme = conn.prepareStatement(sqlFilme, Statement.RETURN_GENERATED_KEYS);
             PreparedStatement stmtPaisCadastro = conn.prepareStatement(sqlPaisCadastro);
             PreparedStatement stmtGeneroCadastro = conn.prepareStatement(sqlGeneroCadastro);
             PreparedStatement stmtGenero = conn.prepareStatement(sqlGenero);
             PreparedStatement stmtPalavra = conn.prepareStatement(sqlPalavra);
             PreparedStatement stmtAtor = conn.prepareStatement(sqlAtor);
             PreparedStatement stmtFilmeAtor = conn.prepareStatement(sqlFilmeAtor)) {

            System.out.println("Iniciando a gravação no banco. Isso pode levar alguns minutos...");
            conn.setAutoCommit(false);

            for (Filme f : filmes) {

                String titulo = f.getTituloOriginal();
                if (titulo != null && titulo.length() > 255) titulo = titulo.substring(0, 255);

                String nome = f.getNome();
                if (nome != null && nome.length() > 255) nome = nome.substring(0, 255);

                stmtFilme.setString(1, nome);
                stmtFilme.setString(2, f.getDataLancamento());

                if (f.getScore() != null) stmtFilme.setDouble(3, f.getScore());
                else stmtFilme.setNull(3, Types.DOUBLE);

                stmtFilme.setString(4, titulo);
                stmtFilme.setString(5, f.getStatus());
                stmtFilme.setString(6, f.getIdiomaOriginal());

                if (f.getOrcamento() != null) stmtFilme.setDouble(7, f.getOrcamento());
                else stmtFilme.setNull(7, Types.DOUBLE);

                if (f.getReceita() != null) stmtFilme.setDouble(8, f.getReceita());
                else stmtFilme.setNull(8, Types.DOUBLE);

                // país: cadastra (se ainda não existir) e o filme aponta para ele via id_pais
                String pais = f.getPais();
                if (pais != null && !pais.isBlank()) {
                    stmtPaisCadastro.setString(1, pais);
                    stmtPaisCadastro.executeUpdate();
                    stmtFilme.setString(9, pais);
                } else {
                    stmtFilme.setNull(9, Types.VARCHAR);
                }

                stmtFilme.executeUpdate();

                try (ResultSet rs = stmtFilme.getGeneratedKeys()) {
                    if (rs.next()) {
                        int idDoFilme = rs.getInt(1);

                        // gêneros: cadastra o gênero (se ainda não existir) e liga ao filme
                        for (String genero : f.getGeneros()) {
                            stmtGeneroCadastro.setString(1, genero);
                            stmtGeneroCadastro.executeUpdate();

                            stmtGenero.setInt(1, idDoFilme);
                            stmtGenero.setString(2, genero);
                            stmtGenero.executeUpdate();
                        }

                        // atores: cadastra o ator (se ainda não existir) e liga ao filme
                        for (AtorPersonagem ap : f.getElenco()) {
                            String ator = ap.getAtor();
                            if (ator != null && ator.length() > 150) ator = ator.substring(0, 150);

                            String personagem = ap.getPersonagem();
                            if (personagem != null && personagem.length() > 255) personagem = personagem.substring(0, 255);

                            stmtAtor.setString(1, ator);
                            stmtAtor.executeUpdate();

                            stmtFilmeAtor.setInt(1, idDoFilme);
                            stmtFilmeAtor.setString(2, personagem);
                            stmtFilmeAtor.setString(3, ator);
                            stmtFilmeAtor.executeUpdate();
                        }
                    }
                }
            }

            // palavras: grava só as mais frequentes de cada gênero
            gravarPalavrasMaisFrequentes(stmtPalavra, filmes);

            conn.commit();
            System.out.println("✅ Todos os filmes foram salvos com sucesso!");

        } catch (SQLException e) {
            System.err.println("❌ Erro no banco de dados: " + e.getMessage());
            throw new RuntimeException("Falha ao importar os filmes.", e);
        }
    }

    // Para cada gênero: conta quantas vezes cada palavra aparece nas sinopses
    // e grava só as QTD_PALAVRAS_POR_GENERO que mais aparecem.
    private void gravarPalavrasMaisFrequentes(PreparedStatement stmtPalavra, List<Filme> filmes) throws SQLException {

        // 1) descobre quais gêneros existem (sem repetir)
        List<String> generos = new ArrayList<>();
        for (Filme f : filmes) {
            for (String genero : f.getGeneros()) {
                if (!generos.contains(genero)) {
                    generos.add(genero);
                }
            }
        }

        for (String genero : generos) {

            // 2) conta as palavras das sinopses dos filmes desse gênero
            // (HashMap: palavra -> quantidade. Uma lista comum ficaria muito lenta aqui)
            HashMap<String, Integer> contagem = new HashMap<>();

            for (Filme f : filmes) {
                if (f.getGeneros().contains(genero) && f.getSinopse() != null) {

                    // sinopse já tratada: palavras separadas por espaço
                    String[] palavras = f.getSinopse().split(" ");

                    for (String palavra : palavras) {
                        if (!palavra.isEmpty()) {
                            if (palavra.length() > 100) palavra = palavra.substring(0, 100);

                            if (contagem.containsKey(palavra)) {
                                contagem.put(palavra, contagem.get(palavra) + 1);
                            } else {
                                contagem.put(palavra, 1);
                            }
                        }
                    }
                }
            }

            // 3) pega a palavra mais frequente, grava, tira da contagem e repete
            for (int i = 0; i < QTD_PALAVRAS_POR_GENERO; i++) {
                String melhorPalavra = null;
                int maiorQuantidade = 0;

                for (String palavra : contagem.keySet()) {
                    int quantidade = contagem.get(palavra);

                    // em caso de empate, fica a que vem primeiro em ordem alfabética
                    if (quantidade > maiorQuantidade
                            || (quantidade == maiorQuantidade && palavra.compareTo(melhorPalavra) < 0)) {
                        melhorPalavra = palavra;
                        maiorQuantidade = quantidade;
                    }
                }

                // acabaram as palavras desse gênero
                if (melhorPalavra == null) break;

                stmtPalavra.setString(1, melhorPalavra);
                stmtPalavra.setInt(2, maiorQuantidade);
                stmtPalavra.setString(3, genero);
                stmtPalavra.executeUpdate();

                contagem.remove(melhorPalavra);
            }
        }
    }
}