package com.panorama.cronjob.service;

import com.panorama.cronjob.exceptions.NullValueException;
import com.panorama.cronjob.model.PendenciaEmailEnvioCron;
import com.panorama.cronjob.template.EmailTemplate;
import com.panorama.mail.config.EmailConfig;
import com.panorama.cronjob.dao.CronDao;
import com.panorama.mail.dao.LogDao;
import com.panorama.mail.model.Log;
import com.panorama.mail.service.EmailService;
import io.github.cdimascio.dotenv.Dotenv;
import jakarta.mail.MessagingException;

import java.util.List;

public class CronService {

    private static final String ORIGEM_LOG = "CronService/CronJob";

    private static final Dotenv dotenv = Dotenv.configure()
            .ignoreIfMissing()
            .load();

    private final EmailConfig config;
    private final LogDao logDao;
    private final EmailService emailService;
    private final CronDao cronDao;

    public CronService() {
        this.config = new EmailConfig(
                "smtp.gmail.com",
                "587",
                getEnv("EMAIL"),
                getEnv("PASSWORD"));
        this.logDao = new LogDao();
        this.emailService = new EmailService(config, this.logDao);
        this.cronDao = new CronDao();
    }

    public boolean start() {
        registrarLog("INFO", "Iniciando execução única do cron de resumo semanal...", false);

        try {
            List<PendenciaEmailEnvioCron> pendentes = cronDao.verificarPublicacoes();

            if (pendentes.isEmpty()) {
                registrarLog("INFO", "Nenhum resumo semanal pendente encontrado.", false);
                return true;
            }

            int enviados = 0;
            int falhas = 0;

            for (PendenciaEmailEnvioCron pendente : pendentes) {
                boolean enviado = enviarEmail(pendente);
                if (enviado) {
                    enviados++;
                    registrarLog("INFO",
                            "Resumo semanal enviado com sucesso para " + pendente.getProdutor().getEmail()
                                    + " (" + pendente.getPublicacoes().size() + " publicações)",
                            false);
                } else {
                    falhas++;
                }
            }

            registrarLog("INFO",
                    "Execução do cron finalizada (" + enviados + " enviados, " + falhas + " falhas).",
                    false);
            return falhas == 0;
        } catch (Exception e) {
            registrarLog("ERROR", "Erro ao processar envio de resumo semanal: " + e.getMessage(), true);
            e.printStackTrace();
            return false;
        }
    }

    public boolean enviarEmail(PendenciaEmailEnvioCron pendente) {

        if (pendente == null) {
            registrarLog("ERROR", "O email pendente está nulo", true);
            throw new NullValueException("O email pendente está nulo");
        }

        String destinatario = pendente.getProdutor().getEmail();
        String assunto = "Você tem publicações não avaliadas";
        String htmlContent = EmailTemplate.htmlResumoPublicacoesPendentes(
                pendente.getProdutor(),
                pendente.getEmpresa(),
                pendente.getPublicacoes());

        try {
            registrarLog("DEBUG",
                    "Enviando resumo semanal para " + destinatario
                            + " (" + pendente.getPublicacoes().size() + " publicações)",
                    false);
            emailService.dispararEmail(destinatario, assunto, htmlContent);
            cronDao.marcarResumoEnviado(pendente.getProdutor().getIdProdutor());
        } catch (MessagingException e) {
            registrarLog("ERROR",
                    "Erro ao enviar resumo semanal para " + destinatario + ": " + e.getMessage(),
                    true);
            return false;
        }

        return true;
    }

    private void registrarLog(String nivel, String mensagem, boolean erro) {
        Log log = new Log(nivel, ORIGEM_LOG, mensagem);
        logDao.inserirLog(log);
        if (erro) {
            System.err.println(log);
        } else {
            System.out.println(log);
        }
    }

    private static String getEnv(String key) {
        String val = System.getenv(key);
        return (val != null && !val.isBlank()) ? val : dotenv.get(key);
    }
}
