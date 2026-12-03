package com.panorama.mail;

import com.panorama.mail.config.EmailConfig;
import com.panorama.mail.dao.EmailDao;
import com.panorama.mail.dao.LogDao;
import com.panorama.mail.model.*;
import com.panorama.mail.service.EmailService;
import io.github.cdimascio.dotenv.Dotenv;

import java.util.List;
import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.TimeUnit;

public class Main {
    private static final Dotenv dotenv = Dotenv.configure()
            .ignoreIfMissing()
            .load();

    public static void main(String[] args) {
        ScheduledExecutorService scheduler = Executors.newSingleThreadScheduledExecutor();

        EmailConfig config = new EmailConfig(
                "smtp.gmail.com",
                "587",
                config("EMAIL"),
                config("PASSWORD")
        );


        LogDao logDao = new LogDao();
        EmailService emailService = new EmailService(config, logDao);
        EmailDao emailDao = new EmailDao();

        Runtime.getRuntime().addShutdownHook(new Thread(() -> {
            Log logEncerramento = new Log("WARN", "Main/JavaMail", "Encerrando worker de e-mails...");
            logDao.inserirLog(logEncerramento);
            System.out.println(logEncerramento);

            scheduler.shutdown();
        }));

        Log logInicio = new Log("INFO", "Main/JavaMail", "Iniciando worker de e-mails...");
        logDao.inserirLog(logInicio);
        System.out.println(logInicio);

        scheduler.scheduleWithFixedDelay(() -> {
            try {
                List<PendenciaEmailEnvio> pendentes = emailDao.verificarEmailPendente();
                for (PendenciaEmailEnvio pendente : pendentes) {
                    Boolean enviado = emailService.enviarEmail(pendente);

                    if (enviado) {
                        String destinatario = pendente.getRoteirista() != null ? pendente.getRoteirista().getEmail() : "desconhecido";
                        Log logEmail = new Log("INFO", "Main/JavaMail",
                                "Email (" + pendente.getTipo() + ") enviado com sucesso para " + destinatario);
                        logDao.inserirLog(logEmail);
                        System.out.println(logEmail);
                    }
                }
                if (pendentes.isEmpty()) {
                    System.out.println("[DEBUG] Nenhum email pendente encontrado...");
                }
            } catch (Exception e) {
                Log logErro = new Log("ERROR", "Main/JavaMail", "Erro ao enviar e-mail: " + e.getMessage());
                logDao.inserirLog(logErro);
                System.err.println(logErro);
                e.printStackTrace();
            }
        }, 0, 15, TimeUnit.SECONDS);

    }

    private static String config(String key) {
        String value = System.getenv(key);
        return value != null && !value.isBlank() ? value : dotenv.get(key);
    }
}
