package com.panorama.mail.dao;

import com.panorama.mail.config.ConnectionProvider;
import com.panorama.mail.model.Log;
import org.springframework.jdbc.core.JdbcTemplate;

public class LogDao {

    ConnectionProvider connectionProvider = new ConnectionProvider();
    public JdbcTemplate jdbcTemplate = connectionProvider.getConnection();

    public Boolean inserirLog(Log log) {
        if (log == null) {
            return false;
        }

        String sql = "INSERT INTO log_execucao(nivel,origem,mensagem,data_hora) VALUES (?,?,?,NOW())";

        try {
            int linhasAfetadas = jdbcTemplate.update(
                    sql,
                    limitar(log.getNivel(), 10),
                    limitar(log.getOrigem(), 100),
                    limitar(log.getMensagem(), 255)
            );
            return linhasAfetadas > 0;
        } catch (Exception e) {
            System.err.println("[ERROR] Erro ao inserir log no banco de dados: " + e.getMessage());
            return false;
        }
    }

    private String limitar(String valor, int max) {
        if (valor == null) {
            return "";
        }
        return valor.length() > max ? valor.substring(0, max) : valor;
    }
}
