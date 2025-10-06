package com.ong.backend.services;

import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.Optional;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.ong.backend.entities.TokenOTP;
import com.ong.backend.repositories.TokenOTPRepository;

@Service
public class OTPService {

    @Autowired
    private TokenOTPRepository tokenOTPRepository;

    @Autowired
    private EmailService emailService;

    private static final int OTP_LENGTH = 6;
    private static final int EXPIRATION_MINUTES = 10;
    private static final SecureRandom random = new SecureRandom();

    @Transactional
    public void gerarEEnviarOTP(String email) {
        // Invalidar tokens ativos anteriores
        tokenOTPRepository.invalidarTokensAtivos(email);

        // Gerar novo token
        String token = gerarTokenNumerico();
        LocalDateTime expiraEm = LocalDateTime.now().plusMinutes(EXPIRATION_MINUTES);

        // Salvar token
        TokenOTP tokenOTP = new TokenOTP(email, token, expiraEm);
        tokenOTPRepository.save(tokenOTP);

        // Enviar por email
        emailService.enviarEmailOTP(email, token);
    }

    public boolean validarOTP(String email, String token) {
        Optional<TokenOTP> tokenOTPOpt = tokenOTPRepository.findByEmailAndTokenAndUsadoFalse(email, token);
        
        if (tokenOTPOpt.isEmpty()) {
            return false;
        }

        TokenOTP tokenOTP = tokenOTPOpt.get();
        
        if (!tokenOTP.isValido()) {
            return false;
        }

        // Marcar como usado
        tokenOTP.setUsado(true);
        tokenOTPRepository.save(tokenOTP);

        return true;
    }

    @Transactional
    public void limparTokensExpirados() {
        tokenOTPRepository.limparTokensExpirados(LocalDateTime.now());
    }

    private String gerarTokenNumerico() {
        StringBuilder token = new StringBuilder();
        for (int i = 0; i < OTP_LENGTH; i++) {
            token.append(random.nextInt(10));
        }
        return token.toString();
    }
}
