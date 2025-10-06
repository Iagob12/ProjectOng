package com.ong.backend.services;

import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.Optional;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.ong.backend.entities.Usuario;
import com.ong.backend.repositories.UsuarioRepository;

@Service
public class VerificationTokenService {

    @Autowired
    private UsuarioRepository usuarioRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private EmailService emailService;

    private static final int TOKEN_LENGTH = 6;
    private static final int EXPIRATION_MINUTES = 15;
    private static final SecureRandom random = new SecureRandom();

    @Transactional
    public void gerarEEnviarTokenVerificacaoEmail(String email) {
        Optional<Usuario> usuarioOpt = usuarioRepository.findByEmail(email);
        if (usuarioOpt.isEmpty()) {
            throw new RuntimeException("Usuário não encontrado");
        }

        Usuario usuario = usuarioOpt.get();
        
        if (usuario.isEmailVerificado()) {
            throw new RuntimeException("Email já verificado");
        }

        // Gerar novo token
        String token = gerarTokenNumerico();
        String hashedToken = passwordEncoder.encode(token);
        LocalDateTime expiraEm = LocalDateTime.now().plusMinutes(EXPIRATION_MINUTES);

        // Salvar token no usuário
        usuario.setEmailVerificationToken(hashedToken);
        usuario.setEmailVerificationTokenExpiryDate(expiraEm);
        usuarioRepository.save(usuario);

        // Enviar por email
        emailService.enviarEmailVerificacao(email, usuario.getNome(), token);
    }

    @Transactional
    public boolean validarTokenVerificacaoEmail(String email, String token) {
        Optional<Usuario> usuarioOpt = usuarioRepository.findByEmail(email);
        if (usuarioOpt.isEmpty()) {
            return false;
        }

        Usuario usuario = usuarioOpt.get();
        
        if (usuario.getEmailVerificationToken() == null || 
            usuario.getEmailVerificationTokenExpiryDate() == null) {
            return false;
        }

        if (usuario.getEmailVerificationTokenExpiryDate().isBefore(LocalDateTime.now())) {
            return false;
        }

        if (!passwordEncoder.matches(token, usuario.getEmailVerificationToken())) {
            return false;
        }

        // Marcar email como verificado e limpar token
        usuario.setEmailVerificado(true);
        usuario.setEmailVerificationToken(null);
        usuario.setEmailVerificationTokenExpiryDate(null);
        usuarioRepository.save(usuario);

        return true;
    }

    @Transactional
    public void gerarEEnviarTokenResetSenha(String email) {
        Optional<Usuario> usuarioOpt = usuarioRepository.findByEmail(email);
        if (usuarioOpt.isEmpty()) {
            throw new RuntimeException("Usuário não encontrado");
        }

        Usuario usuario = usuarioOpt.get();

        // Gerar novo token
        String token = gerarTokenNumerico();
        String hashedToken = passwordEncoder.encode(token);
        LocalDateTime expiraEm = LocalDateTime.now().plusMinutes(EXPIRATION_MINUTES);

        // Salvar token no usuário
        usuario.setPasswordResetToken(hashedToken);
        usuario.setPasswordResetTokenExpiryDate(expiraEm);
        usuarioRepository.save(usuario);

        // Enviar por email
        emailService.enviarEmailResetSenha(email, usuario.getNome(), token);
    }

    @Transactional
    public boolean validarEResetarSenha(String email, String token, String novaSenha) {
        Optional<Usuario> usuarioOpt = usuarioRepository.findByEmail(email);
        if (usuarioOpt.isEmpty()) {
            return false;
        }

        Usuario usuario = usuarioOpt.get();
        
        if (usuario.getPasswordResetToken() == null || 
            usuario.getPasswordResetTokenExpiryDate() == null) {
            return false;
        }

        if (usuario.getPasswordResetTokenExpiryDate().isBefore(LocalDateTime.now())) {
            return false;
        }

        if (!passwordEncoder.matches(token, usuario.getPasswordResetToken())) {
            return false;
        }

        // Atualizar senha e limpar token
        usuario.setSenha(passwordEncoder.encode(novaSenha));
        usuario.setPasswordResetToken(null);
        usuario.setPasswordResetTokenExpiryDate(null);
        usuarioRepository.save(usuario);

        return true;
    }

    @Transactional
    public void limparTokensExpirados() {
        LocalDateTime agora = LocalDateTime.now();
        usuarioRepository.limparTokensExpirados(agora);
    }

    private String gerarTokenNumerico() {
        StringBuilder token = new StringBuilder();
        for (int i = 0; i < TOKEN_LENGTH; i++) {
            token.append(random.nextInt(10));
        }
        return token.toString();
    }
}
