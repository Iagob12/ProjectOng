package com.ong.backend.services;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

@Service
public class EmailService {

    @Autowired
    private JavaMailSender mailSender;

    @Value("${spring.mail.username:noreply@ong.com}")
    private String fromEmail;

    public void enviarEmailOTP(String destinatario, String token) {
        try {
            SimpleMailMessage message = new SimpleMailMessage();
            message.setFrom(fromEmail);
            message.setTo(destinatario);
            message.setSubject("Código de Acesso - ONG");
            message.setText(construirMensagemOTP(token));
            
            mailSender.send(message);
        } catch (Exception e) {
            throw new RuntimeException("Erro ao enviar email: " + e.getMessage());
        }
    }

    public void enviarEmailBoasVindas(String destinatario, String nome) {
        try {
            SimpleMailMessage message = new SimpleMailMessage();
            message.setFrom(fromEmail);
            message.setTo(destinatario);
            message.setSubject("Bem-vindo à ONG!");
            message.setText(construirMensagemBoasVindas(nome));
            
            mailSender.send(message);
        } catch (Exception e) {
            // Log do erro, mas não falha o processo de registro
            System.err.println("Erro ao enviar email de boas-vindas: " + e.getMessage());
        }
    }

    public void enviarEmailVerificacao(String destinatario, String nome, String token) {
        try {
            SimpleMailMessage message = new SimpleMailMessage();
            message.setFrom(fromEmail);
            message.setTo(destinatario);
            message.setSubject("Verificação de Email - ONG");
            message.setText(construirMensagemVerificacaoEmail(nome, token));
            
            mailSender.send(message);
        } catch (Exception e) {
            throw new RuntimeException("Erro ao enviar email de verificação: " + e.getMessage());
        }
    }

    public void enviarEmailResetSenha(String destinatario, String nome, String token) {
        try {
            SimpleMailMessage message = new SimpleMailMessage();
            message.setFrom(fromEmail);
            message.setTo(destinatario);
            message.setSubject("Reset de Senha - ONG");
            message.setText(construirMensagemResetSenha(nome, token));
            
            mailSender.send(message);
        } catch (Exception e) {
            throw new RuntimeException("Erro ao enviar email de reset de senha: " + e.getMessage());
        }
    }

    private String construirMensagemOTP(String token) {
        return String.format(
            "Olá!\n\n" +
            "Seu código de acesso é: %s\n\n" +
            "Este código é válido por 10 minutos.\n\n" +
            "Se você não solicitou este código, ignore este email.\n\n" +
            "Atenciosamente,\n" +
            "Equipe ONG",
            token
        );
    }

    private String construirMensagemBoasVindas(String nome) {
        return String.format(
            "Olá %s!\n\n" +
            "Bem-vindo à nossa ONG!\n\n" +
            "Sua conta foi criada com sucesso. Agora você pode acessar todos os nossos serviços.\n\n" +
            "Atenciosamente,\n" +
            "Equipe ONG",
            nome
        );
    }

    private String construirMensagemVerificacaoEmail(String nome, String token) {
        return String.format(
            "Olá %s!\n\n" +
            "Para completar seu cadastro, por favor verifique seu email.\n\n" +
            "Seu código de verificação é: %s\n\n" +
            "Este código é válido por 15 minutos.\n\n" +
            "Se você não criou uma conta em nossa ONG, ignore este email.\n\n" +
            "Atenciosamente,\n" +
            "Equipe ONG",
            nome, token
        );
    }

    private String construirMensagemResetSenha(String nome, String token) {
        return String.format(
            "Olá %s!\n\n" +
            "Você solicitou um reset de senha para sua conta na ONG.\n\n" +
            "Seu código de reset é: %s\n\n" +
            "Este código é válido por 15 minutos.\n\n" +
            "Se você não solicitou este reset, ignore este email.\n\n" +
            "Atenciosamente,\n" +
            "Equipe ONG",
            nome, token
        );
    }
}
