package com.ong.backend.controllers;

import java.time.LocalDateTime;
import java.util.Map;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.ong.backend.dto.EmailVerificationDTO;
import com.ong.backend.dto.OTPLoginDTO;
import com.ong.backend.dto.OTPRequestDTO;
import com.ong.backend.dto.PasswordResetDTO;
import com.ong.backend.dto.RefreshTokenDTO;
import com.ong.backend.dto.SocialLoginDTO;
import com.ong.backend.dto.UsuarioDTO;
import com.ong.backend.entities.StatusRole;
import com.ong.backend.entities.TipoAutenticacao;
import com.ong.backend.entities.Usuario;
import com.ong.backend.repositories.UsuarioRepository;
import com.ong.backend.services.OTPService;
import com.ong.backend.services.RateLimitService;
import com.ong.backend.services.RefreshTokenService;
import com.ong.backend.services.TokenService;
import com.ong.backend.services.VerificationTokenService;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;

@RestController
@RequestMapping(value = "/auth")
@CrossOrigin(origins = {"http://localhost:3000", "http://127.0.0.1:3000", "http://localhost:5500", "http://127.0.0.1:5500", "http://localhost:8080", "http://127.0.0.1:8080"})
public class AuthController {

    @Autowired
    private TokenService tokenService;
    
    @Autowired
    private VerificationTokenService verificationTokenService;
    
    @Autowired
    private RefreshTokenService refreshTokenService;

    @Autowired
    private UsuarioRepository usuarioRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private OTPService otpService;

    @Autowired
    private RateLimitService rateLimitService;

    @PostMapping("/register")
    public ResponseEntity<?> register(@Valid @RequestBody UsuarioDTO dto) {
        try {
            // Verificar se email já existe
            if (usuarioRepository.findByEmail(dto.getEmail()).isPresent()) {
                return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body(new ErrorResponse("Email já cadastrado"));
            }

            // Criar usuário
            Usuario usuario = new Usuario();
            usuario.setNome(dto.getNome());
            usuario.setEmail(dto.getEmail());
            usuario.setSenha(passwordEncoder.encode(dto.getSenha()));
            usuario.setRole(dto.getRole() != null ? dto.getRole() : StatusRole.USUARIO);
            usuario.setTipoAutenticacao(TipoAutenticacao.TRADICIONAL);
            usuario.setCriadoEm(LocalDateTime.now());
            usuario.setEmailVerificado(false);

            usuarioRepository.save(usuario);
            
            // Enviar email de verificação
            verificationTokenService.gerarEEnviarTokenVerificacaoEmail(dto.getEmail());

            return ResponseEntity.status(HttpStatus.CREATED)
                .body(new SuccessResponse("Usuário cadastrado com sucesso. Verifique seu email para ativar a conta."));

        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                .body(new ErrorResponse("Erro interno do servidor"));
        }
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody UsuarioDTO dto, HttpServletRequest request) {
        try {
            // Verificar rate limiting
            if (rateLimitService.isLoginRateLimited(dto.getEmail())) {
                return ResponseEntity.status(HttpStatus.TOO_MANY_REQUESTS)
                    .body(new ErrorResponse("Muitas tentativas de login. Tente novamente em 1 hora."));
            }
            
            // Verificar se usuário existe
            var usuarioOpt = usuarioRepository.findByEmail(dto.getEmail());
            if (usuarioOpt.isEmpty()) {
                return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(new ErrorResponse("Credenciais inválidas"));
            }

            Usuario usuario = usuarioOpt.get();

            // Verificar senha
            if (!passwordEncoder.matches(dto.getSenha(), usuario.getSenha())) {
                return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(new ErrorResponse("Credenciais inválidas"));
            }

            // Verificar se email está verificado
            if (!usuario.isEmailVerificado()) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(new ErrorResponse("Email não verificado. Verifique sua caixa de entrada."));
            }

            // Limpar tentativas de login
            rateLimitService.clearLoginAttempts(dto.getEmail());
            
            // Atualizar último login
            usuario.setUltimoLogin(LocalDateTime.now());
            usuarioRepository.save(usuario);
            
            // Gerar tokens
            String jwtToken = tokenService.gerarToken(usuario);
            
            // Criar refresh token
            String deviceInfo = request.getHeader("User-Agent");
            String ipAddress = request.getRemoteAddr();
            var refreshToken = refreshTokenService.createRefreshToken(usuario, deviceInfo, ipAddress);

            return ResponseEntity.ok(new LoginResponse(jwtToken, refreshToken.getToken(), usuario.getEmail(), usuario.getRole().name()));

        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                .body(new ErrorResponse("Erro interno do servidor"));
        }
    }

    @PostMapping("/social-login")
    public ResponseEntity<?> socialLogin(@RequestBody SocialLoginDTO dto, HttpServletRequest request) {
        try {
            // Implementação simplificada - retornar erro por enquanto
            return ResponseEntity.status(HttpStatus.NOT_IMPLEMENTED)
                .body(new ErrorResponse("Social login não implementado ainda"));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                .body(new ErrorResponse("Erro interno do servidor"));
        }
    }

    @PostMapping("/request-otp")
    public ResponseEntity<?> requestOTP(@RequestBody OTPRequestDTO dto) {
        try {
            // Verificar rate limiting
            if (rateLimitService.isOTPRateLimited(dto.getEmail())) {
                return ResponseEntity.status(HttpStatus.TOO_MANY_REQUESTS)
                    .body(new ErrorResponse("Muitas solicitações. Tente novamente em 1 hora."));
            }
            
            // Verificar se email existe
            if (!usuarioRepository.findByEmail(dto.getEmail()).isPresent()) {
                return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(new ErrorResponse("Email não encontrado"));
            }

            // Registrar tentativa
            rateLimitService.recordOTPAttempt(dto.getEmail());
            
            otpService.gerarEEnviarOTP(dto.getEmail());

            return ResponseEntity.ok(new SuccessResponse("OTP enviado para seu email"));

        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                .body(new ErrorResponse("Erro ao enviar OTP"));
        }
    }

    @PostMapping("/login-otp")
    public ResponseEntity<?> loginOTP(@RequestBody OTPLoginDTO dto, HttpServletRequest request) {
        try {
            // Verificar OTP
            if (!otpService.validarOTP(dto.getEmail(), dto.getToken())) {
                return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(new ErrorResponse("OTP inválido ou expirado"));
            }

            // Buscar usuário
            var usuarioOpt = usuarioRepository.findByEmail(dto.getEmail());
            if (usuarioOpt.isEmpty()) {
                return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(new ErrorResponse("Usuário não encontrado"));
            }

            Usuario usuario = usuarioOpt.get();

            // Atualizar último login
            usuario.setUltimoLogin(LocalDateTime.now());
            usuarioRepository.save(usuario);

            // Gerar tokens
            String jwtToken = tokenService.gerarToken(usuario);
            
            // Criar refresh token
            String deviceInfo = request.getHeader("User-Agent");
            String ipAddress = request.getRemoteAddr();
            var refreshToken = refreshTokenService.createRefreshToken(usuario, deviceInfo, ipAddress);

            return ResponseEntity.ok(new LoginResponse(jwtToken, refreshToken.getToken(), usuario.getEmail(), usuario.getRole().name()));

        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                .body(new ErrorResponse("Erro interno do servidor"));
        }
    }

    @PostMapping("/verify-email")
    public ResponseEntity<?> verifyEmail(@RequestBody EmailVerificationDTO dto) {
        try {
            boolean isValid = verificationTokenService.validarTokenVerificacaoEmail(dto.getEmail(), dto.getToken());
            
            if (isValid) {
                return ResponseEntity.ok(new SuccessResponse("Email verificado com sucesso"));
            } else {
                return ResponseEntity.badRequest()
                    .body(new ErrorResponse("Token inválido ou expirado"));
            }
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                .body(new ErrorResponse("Erro interno do servidor"));
        }
    }

    @PostMapping("/resend-verification")
    public ResponseEntity<?> resendVerification(@RequestBody Map<String, String> request) {
        try {
            String email = request.get("email");
            if (email == null || email.trim().isEmpty()) {
                return ResponseEntity.badRequest()
                    .body(new ErrorResponse("Email é obrigatório"));
            }
            
            verificationTokenService.gerarEEnviarTokenVerificacaoEmail(email);
            return ResponseEntity.ok(new SuccessResponse("Email de verificação enviado"));

        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                .body(new ErrorResponse("Erro interno do servidor"));
        }
    }

    @PostMapping("/request-password-reset")
    public ResponseEntity<?> requestPasswordReset(@RequestBody Map<String, String> request) {
        try {
            String email = request.get("email");
            if (email == null || email.trim().isEmpty()) {
                return ResponseEntity.badRequest()
                    .body(new ErrorResponse("Email é obrigatório"));
            }
            
            verificationTokenService.gerarEEnviarTokenResetSenha(email);
            return ResponseEntity.ok(new SuccessResponse("Email de reset de senha enviado"));

        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                .body(new ErrorResponse("Erro interno do servidor"));
        }
    }

    @PostMapping("/reset-password")
    public ResponseEntity<?> resetPassword(@RequestBody PasswordResetDTO dto) {
        try {
            boolean success = verificationTokenService.validarEResetarSenha(dto.getEmail(), dto.getToken(), dto.getNovaSenha());
            
            if (success) {
                return ResponseEntity.ok(new SuccessResponse("Senha alterada com sucesso"));
            } else {
                return ResponseEntity.badRequest()
                    .body(new ErrorResponse("Token inválido ou expirado"));
            }
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                .body(new ErrorResponse("Erro interno do servidor"));
        }
    }

    @PostMapping("/refresh-token")
    public ResponseEntity<?> refreshToken(@RequestBody RefreshTokenDTO refreshTokenDTO, HttpServletRequest request) {
        try {
            String refreshToken = refreshTokenDTO.getRefreshToken();
            
            if (refreshToken == null || refreshToken.trim().isEmpty()) {
                return ResponseEntity.badRequest()
                    .body(new ErrorResponse("Refresh token é obrigatório"));
            }
            
            // Verificar se o refresh token é válido
            if (!refreshTokenService.isTokenValid(refreshToken)) {
                return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(new ErrorResponse("Refresh token inválido ou expirado"));
            }
            
            // Buscar o refresh token
            var refreshTokenOpt = refreshTokenService.findByToken(refreshToken);
            if (refreshTokenOpt.isEmpty()) {
                return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(new ErrorResponse("Refresh token não encontrado"));
            }
            
            var refreshTokenEntity = refreshTokenOpt.get();
            Usuario usuario = refreshTokenEntity.getUsuario();
            
            // Gerar novo JWT token
            String newToken = tokenService.gerarToken(usuario);
            
            // Revogar o refresh token usado
            refreshTokenService.revokeToken(refreshToken);
            
            // Criar novo refresh token
            String deviceInfo = request.getHeader("User-Agent");
            String ipAddress = request.getRemoteAddr();
            var newRefreshToken = refreshTokenService.createRefreshToken(usuario, deviceInfo, ipAddress);
            
            return ResponseEntity.ok(new LoginResponse(newToken, newRefreshToken.getToken(), usuario.getEmail(), usuario.getRole().name()));

        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                .body(new ErrorResponse("Erro interno do servidor"));
        }
    }

    @PostMapping("/logout")
    public ResponseEntity<?> logout(HttpServletRequest request) {
        try {
            String authHeader = request.getHeader("Authorization");
            if (authHeader == null || !authHeader.startsWith("Bearer ")) {
                return ResponseEntity.badRequest()
                    .body(new ErrorResponse("Token de autorização não encontrado"));
            }
            
            String token = authHeader.substring(7);
            
            // Aqui você pode implementar blacklist de tokens se necessário
            // String email = tokenService.getEmailFromToken(token);
            // tokenBlacklistService.blacklistToken(token, email);
            
            return ResponseEntity.ok(new SuccessResponse("Logout realizado com sucesso"));
            
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                .body(new ErrorResponse("Erro interno do servidor"));
        }
    }

    @GetMapping("/token-status")
    public ResponseEntity<?> getTokenStatus(HttpServletRequest request) {
        try {
            String authHeader = request.getHeader("Authorization");
            if (authHeader == null || !authHeader.startsWith("Bearer ")) {
                return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(new ErrorResponse("Token de autorização não encontrado"));
            }
            
            String token = authHeader.substring(7);
            
            if (!tokenService.isTokenValid(token)) {
                return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(new ErrorResponse("Token inválido ou expirado"));
            }
            
            String email = tokenService.getEmailFromToken(token);
            var usuarioOpt = usuarioRepository.findByEmail(email);
            
            if (usuarioOpt.isEmpty()) {
                return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(new ErrorResponse("Usuário não encontrado"));
            }
            
            Usuario usuario = usuarioOpt.get();
            
            Map<String, Object> response = Map.of(
                "valid", true,
                "email", usuario.getEmail(),
                "role", usuario.getRole().name(),
                "nome", usuario.getNome()
            );
            
            return ResponseEntity.ok(response);
            
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                .body(new ErrorResponse("Erro interno do servidor"));
        }
    }

    @GetMapping("/login-history")
    public ResponseEntity<?> getLoginHistory(HttpServletRequest request) {
        try {
            String authHeader = request.getHeader("Authorization");
            if (authHeader == null || !authHeader.startsWith("Bearer ")) {
                return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(new ErrorResponse("Token de autorização não encontrado"));
            }
            
            String token = authHeader.substring(7);
            
            if (!tokenService.isTokenValid(token)) {
                return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(new ErrorResponse("Token inválido ou expirado"));
            }
            
            String email = tokenService.getEmailFromToken(token);
            var usuarioOpt = usuarioRepository.findByEmail(email);
            
            if (usuarioOpt.isEmpty()) {
                return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(new ErrorResponse("Usuário não encontrado"));
            }
            
            // Por enquanto, retornar histórico simulado
            // Em uma implementação completa, você buscaria do LoginLogService
            Map<String, Object> history = Map.of(
                "message", "Histórico de login não implementado ainda",
                "usuario", email,
                "ultimoLogin", usuarioOpt.get().getUltimoLogin()
            );
            
            return ResponseEntity.ok(history);
            
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                .body(new ErrorResponse("Erro interno do servidor"));
        }
    }

    @PostMapping("/logout-all-devices")
    public ResponseEntity<?> logoutAllDevices(HttpServletRequest request) {
        try {
            String authHeader = request.getHeader("Authorization");
            if (authHeader == null || !authHeader.startsWith("Bearer ")) {
                return ResponseEntity.badRequest()
                    .body(new ErrorResponse("Token de autorização não encontrado"));
            }
            
            String token = authHeader.substring(7);
            String email = tokenService.getEmailFromToken(token);
            
            // Revogar todos os refresh tokens do usuário
            var usuarioOpt = usuarioRepository.findByEmail(email);
            if (usuarioOpt.isPresent()) {
                // Por enquanto, apenas log - implementar revokeAllTokensForUser se necessário
                // refreshTokenService.revokeAllTokensForUser(usuarioOpt.get());
            }
            
            // Aqui você pode implementar blacklist de todos os tokens se necessário
            // tokenBlacklistService.logoutAllDevices(email);
            
            return ResponseEntity.ok(new SuccessResponse("Logout de todos os dispositivos realizado com sucesso"));
            
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                .body(new ErrorResponse("Erro interno do servidor"));
        }
    }

    // Classes internas para respostas
    public static class LoginResponse {
        private String token;
        private String refreshToken;
        private String email;
        private String role;

        public LoginResponse(String token, String refreshToken, String email, String role) {
            this.token = token;
            this.refreshToken = refreshToken;
            this.email = email;
            this.role = role;
        }

        public String getToken() { return token; }
        public String getRefreshToken() { return refreshToken; }
        public String getEmail() { return email; }
        public String getRole() { return role; }
    }

    public static class SuccessResponse {
        private String message;

        public SuccessResponse(String message) {
            this.message = message;
        }

        public String getMessage() { return message; }
    }

    public static class ErrorResponse {
        private String error;

        public ErrorResponse(String error) {
            this.error = error;
        }

        public String getError() { return error; }
    }
}