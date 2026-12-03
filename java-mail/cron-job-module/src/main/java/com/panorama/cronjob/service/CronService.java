package com.panorama.cronjob.service;

import com.panorama.cronjob.exceptions.NullValueException;
import com.panorama.cronjob.model.PendenciaEmailEnvioCron;
import com.panorama.cronjob.model.Publicacao;
import com.panorama.cronjob.template.EmailTemplate;
import com.panorama.mail.config.EmailConfig;
import com.panorama.cronjob.dao.CronDao;
import com.panorama.mail.dao.LogDao;
import com.panorama.mail.model.Log;
import com.panorama.mail.model.PendenciaEmailEnvio;
import com.panorama.mail.service.EmailService;
import io.github.cdimascio.dotenv.Dotenv;
import jakarta.mail.MessagingException;

import java.util.List;
import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.TimeUnit;

public class CronService {

    private static final String ORIGEM_LOG = "CronService/CronJob";

    private static final Dotenv dotenv = Dotenv.configure()
            .ignoreIfMissing()
            .load();

    private final ScheduledExecutorService scheduler = Executors.newSingleThreadScheduledExecutor();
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

    public void start() {
        Runtime.getRuntime().addShutdownHook(new Thread(() -> {
            registrarLog("WARN", "Encerrando worker de resumo semanal...", false);
            scheduler.shutdown();
            try {
                if (!scheduler.awaitTermination(10, TimeUnit.SECONDS)) {
                    scheduler.shutdownNow();
                }
            } catch (InterruptedException e) {
                registrarLog("ERROR", "Interrupção ao encerrar worker de resumo semanal: " + e.getMessage(), true);
                scheduler.shutdownNow();
                Thread.currentThread().interrupt();
            }
        }));

        registrarLog("INFO", "Iniciando worker de resumo semanal...", false);

        scheduler.scheduleWithFixedDelay(() -> {
            try {
                List<PendenciaEmailEnvioCron> pendentes = cronDao.verificarPublicacoes();

                if (pendentes.isEmpty()) {
                    System.out.println("[DEBUG] Nenhum email pendente encontrado...");
                    return;
                }

                for (PendenciaEmailEnvioCron pendente : pendentes) {
                    Boolean enviado = enviarEmail(pendente);
                    if (Boolean.TRUE.equals(enviado)) {
                        registrarLog("INFO",
                                "Resumo semanal enviado com sucesso para " + pendente.getProdutor().getEmail()
                                        + " (" + pendente.getPublicacoes().size() + " publicações)",
                                false);
                    }
                }
            } catch (Exception e) {
                registrarLog("ERROR", "Erro ao processar envio de resumo semanal: " + e.getMessage(), true);
                e.printStackTrace();
            }
        }, 0, 15, TimeUnit.SECONDS);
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
        String val = dotenv.get(key);
        return (val != null && !val.isBlank()) ? val : System.getenv(key);
    }
}
