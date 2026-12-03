package com.panorama.mail.service;

import com.panorama.mail.config.EmailConfig;
import com.panorama.mail.dao.EmailDao;
import com.panorama.mail.dao.FeedbackDao;
import com.panorama.mail.dao.*;
import com.panorama.mail.model.*;
import com.panorama.mail.template.EmailTemplates;
import jakarta.mail.MessagingException;
import jakarta.mail.*;
import jakarta.mail.internet.InternetAddress;
import jakarta.mail.internet.MimeMessage;

import java.time.LocalTime;
import java.util.Properties;

public class EmailService {
    private static final String ORIGEM_LOG = "EmailService/JavaMail";

    private final EmailConfig config;
    private final LogDao logDao;
    private EmailDao emailDao;
    private Session session;

    public EmailService(EmailConfig config) {
        this(config, new LogDao());
    }

    public EmailService(EmailConfig config, LogDao logDao) {
        this.config = config;
        this.logDao = logDao != null ? logDao : new LogDao();
        Properties props = new Properties();
        props.put("mail.smtp.auth", "true");
        props.put("mail.smtp.starttls.enable", "true");
        props.put("mail.smtp.host", config.getHost());
        props.put("mail.smtp.port", config.getPort());
        props.put("mail.smtp.connectiontimeout", "5000");
        props.put("mail.smtp.timeout", "10000");
        props.put("mail.smtp.writetimeout", "10000");

        this.session = Session.getInstance(props, new Authenticator() {
            @Override
            protected PasswordAuthentication getPasswordAuthentication() {
                return new PasswordAuthentication(config.getUsername(), config.getPassword());
            }
        });
    }

    public boolean enviarEmail(PendenciaEmailEnvio pendencia) throws MessagingException {
        String tipo = pendencia.getTipo();
        Integer status = pendencia.getStatus();
        Roteirista roteirista = pendencia.getRoteirista();
        Empresa empresa = pendencia.getEmpresa();

        if ("TOKEN".equals(tipo)) {
            Token token = pendencia.getToken();
            String assunto = "Envio do Token da Panorama";
            String html = EmailTemplates.htmlToken(empresa, token);

            registrarLog("DEBUG", "Enviando email de token para " + roteirista.getEmail());

            dispararEmail(roteirista.getEmail(), assunto, html);
            new TokenDao().marcarComoEnviado(token.getToken());

            return true;
        }

        if (!dentroDoHorarioPermitido(roteirista)) {
            registrarLog("WARN", "Roteirista " + roteirista.getNome() + " fora do horário permitido ("
                    + roteirista.getHorarioInicio().toLocalTime() + " - "
                    + roteirista.getHorarioFim().toLocalTime() + ")");
            return false;
        }

        Produtor produtor = pendencia.getProdutor();

        if ("FEEDBACK".equals(tipo)) {
            Feedback feedback = pendencia.getFeedback();

            registrarLog("DEBUG", "Enviando email de feedback (status " + status + ") para " + roteirista.getEmail());

            if (Integer.valueOf(2).equals(status)) {
                dispararEmail(
                        roteirista.getEmail(),
                        "Um produtor da sua empresa te mandou um feedback",
                        EmailTemplates.htmlFeedback(roteirista, produtor, empresa));
                new FeedbackDao().marcarComoEnviado(feedback.getId());

            } else if (Integer.valueOf(3).equals(status)) {
                dispararEmail(
                        roteirista.getEmail(),
                        "Um produtor da sua empresa te editou um feedback",
                        EmailTemplates.htmlFeedbackEditado(roteirista, produtor, empresa));
                new FeedbackDao().marcarComoEnviado(feedback.getId());
            }

        } else if ("AVALIACAO".equals(tipo)) {
            Avaliacao avaliacao = pendencia.getAvaliacao();

            registrarLog("DEBUG", "Enviando email de avaliação (status " + status + ") para " + roteirista.getEmail());

            if (Integer.valueOf(0).equals(status) || Integer.valueOf(2).equals(status)) {
                dispararEmail(
                        roteirista.getEmail(),
                        "Um produtor da sua empresa te mandou uma avaliação da publicação",
                        EmailTemplates.htmlAvaliacao(roteirista, produtor, empresa, avaliacao.getNota()));
                new AvaliacaoDao().marcarComoEnviado(avaliacao.getIdAvaliacao());
            } else if (Integer.valueOf(3).equals(status)) {
                dispararEmail(
                        roteirista.getEmail(),
                        "Um produtor da sua empresa te editou uma avaliação da publicação",
                        EmailTemplates.htmlAvaliacaoEditada(roteirista, produtor, empresa, avaliacao.getNota()));
                new AvaliacaoDao().marcarComoEnviado(avaliacao.getIdAvaliacao());
            }
        }

        return true;
    }

    private void registrarLog(String nivel, String mensagem) {
        Log log = new Log(nivel, ORIGEM_LOG, mensagem);
        logDao.inserirLog(log);
        System.out.println(log);
    }

    private boolean dentroDoHorarioPermitido(Roteirista roteirista) {
        if (roteirista.getHorarioInicio() == null || roteirista.getHorarioFim() == null) {
            return true; // Ou false, dependendo da regra caso não tenha horário configurado
        }
        LocalTime agora = LocalTime.now();
        LocalTime inicio = roteirista.getHorarioInicio().toLocalTime();
        LocalTime fim = roteirista.getHorarioFim().toLocalTime();

        return !agora.isBefore(inicio) && !agora.isAfter(fim);
    }

    public void dispararEmail(String destinatario, String assunto, String htmlContent) throws MessagingException {

        Message message = new MimeMessage(session);
        message.setFrom(new InternetAddress(config.getUsername()));
        message.setRecipients(Message.RecipientType.TO, InternetAddress.parse(destinatario));
        message.setSubject(assunto);
        message.setContent(htmlContent, "text/html; charset=utf-8");

        Transport.send(message);
    }

}
