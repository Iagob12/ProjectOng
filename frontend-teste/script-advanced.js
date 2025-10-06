// Sistema de Autenticação Avançado - JavaScript
const BASE_URL = 'http://localhost:8080';
let currentJWT = null;
let currentRefreshToken = null;

// Verificar status do servidor
async function checkServerStatus() {
    try {
        const response = await fetch(`${BASE_URL}/auth/token-status`, {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json'
            }
        });
        
        const statusElement = document.getElementById('server-status');
        if (response.status === 401 || response.status === 400) {
            statusElement.innerHTML = '🟢 Servidor online (sem autenticação)';
            statusElement.style.color = '#28a745';
        } else if (response.ok) {
            statusElement.innerHTML = '🟢 Servidor online';
            statusElement.style.color = '#28a745';
        } else {
            statusElement.innerHTML = '🟡 Servidor online (resposta inesperada)';
            statusElement.style.color = '#ffc107';
        }
    } catch (error) {
        const statusElement = document.getElementById('server-status');
        statusElement.innerHTML = '🔴 Servidor offline';
        statusElement.style.color = '#dc3545';
    }
}

// Mostrar endpoint específico
function showEndpoint(endpoint, button) {
    // Remover classe active de todos os botões
    document.querySelectorAll('.endpoint-btn').forEach(btn => btn.classList.remove('active'));
    
    // Adicionar classe active ao botão clicado
    button.classList.add('active');
    
    // Esconder todas as seções
    document.querySelectorAll('.endpoint-section').forEach(section => {
        section.style.display = 'none';
    });
    
    // Mostrar seção específica
    const targetSection = document.getElementById(`${endpoint}-endpoint`);
    if (targetSection) {
        targetSection.style.display = 'block';
    }
}

// Validação de senha em tempo real
function validatePassword(input) {
    const password = input.value;
    const strengthDiv = document.getElementById(input.id === 'senha' ? 'password-strength' : 'reset-password-strength');
    
    if (!password) {
        strengthDiv.innerHTML = '';
        return;
    }
    
    let score = 0;
    let feedback = [];
    
    // Critérios de validação
    if (password.length >= 8) score++;
    else feedback.push('Mínimo 8 caracteres');
    
    if (/[a-z]/.test(password)) score++;
    else feedback.push('Pelo menos uma letra minúscula');
    
    if (/[A-Z]/.test(password)) score++;
    else feedback.push('Pelo menos uma letra maiúscula');
    
    if (/\d/.test(password)) score++;
    else feedback.push('Pelo menos um número');
    
    if (/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>/?]/.test(password)) score++;
    else feedback.push('Pelo menos um caractere especial');
    
    // Verificar senhas comuns
    const commonPasswords = ['password', '123456', 'qwerty', 'admin', 'senha', 'teste'];
    if (commonPasswords.includes(password.toLowerCase())) {
        feedback.push('Esta é uma senha comum');
        score = 0;
    }
    
    // Verificar sequências
    if (/(.)\1{2,}/.test(password)) {
        feedback.push('Evite caracteres repetidos');
        score = Math.max(0, score - 1);
    }
    
    // Exibir resultado
    let strengthClass = 'strength-weak';
    let strengthText = 'Fraca';
    
    if (score >= 5) {
        strengthClass = 'strength-strong';
        strengthText = 'Forte';
    } else if (score >= 4) {
        strengthClass = 'strength-good';
        strengthText = 'Boa';
    } else if (score >= 3) {
        strengthClass = 'strength-fair';
        strengthText = 'Razoável';
    }
    
    strengthDiv.innerHTML = `
        <div class="strength-bar">
            <div class="strength-fill ${strengthClass}"></div>
        </div>
        <div class="validation-feedback ${score >= 4 ? 'validation-success' : 'validation-error'}">
            <strong>Força da senha: ${strengthText}</strong>
            ${feedback.length > 0 ? '<br>' + feedback.join(', ') : ''}
        </div>
    `;
}

// Validação de email em tempo real
function validateEmail(input) {
    const email = input.value;
    const validationDiv = document.getElementById('email-validation');
    
    if (!email) {
        validationDiv.innerHTML = '';
        return;
    }
    
    const emailRegex = /^[a-zA-Z0-9_!#$%&'*+/=?`{|}~^.-]+@[a-zA-Z0-9.-]+$/;
    const isValid = emailRegex.test(email) && email.length <= 254;
    
    // Verificar domínios temporários
    const disposableDomains = ['mailinator.com', 'tempmail.com', 'guerrillamail.com', '10minutemail.com'];
    const domain = email.split('@')[1];
    const isDisposable = disposableDomains.includes(domain?.toLowerCase());
    
    if (isValid && !isDisposable) {
        validationDiv.innerHTML = '<span class="email-valid">✅ Email válido</span>';
    } else if (isDisposable) {
        validationDiv.innerHTML = '<span class="email-invalid">❌ Emails temporários não são permitidos</span>';
    } else {
        validationDiv.innerHTML = '<span class="email-invalid">❌ Formato de email inválido</span>';
    }
}

// Função genérica para fazer requisições
async function makeRequest(endpoint, method, data = null, useAuth = false) {
    const url = `${BASE_URL}${endpoint}`;
    const options = {
        method: method,
        headers: {
            'Content-Type': 'application/json'
        }
    };
    
    if (useAuth && currentJWT) {
        options.headers['Authorization'] = `Bearer ${currentJWT}`;
    }
    
    if (data) {
        options.body = JSON.stringify(data);
    }
    
    try {
        const response = await fetch(url, options);
        const responseData = await response.json();
        
        logRequest(method, endpoint, data, response.status, responseData);
        
        return {
            success: response.ok,
            status: response.status,
            data: responseData
        };
    } catch (error) {
        logRequest(method, endpoint, data, 'ERROR', { error: error.message });
        return {
            success: false,
            status: 'ERROR',
            data: { error: error.message }
        };
    }
}

// Log de requisições
function logRequest(method, endpoint, requestData, status, responseData) {
    const logElement = document.getElementById('request-log');
    const timestamp = new Date().toLocaleTimeString();
    
    const logEntry = document.createElement('div');
    logEntry.className = 'log-entry';
    logEntry.innerHTML = `
        <div class="log-header">
            <span class="log-method">${method}</span>
            <span class="log-endpoint">${endpoint}</span>
            <span class="log-status status-${status === 200 ? 'success' : status >= 400 ? 'error' : 'info'}">${status}</span>
            <span class="log-time">${timestamp}</span>
        </div>
        <div class="log-details">
            <details>
                <summary>Request</summary>
                <pre>${JSON.stringify(requestData, null, 2)}</pre>
            </details>
            <details>
                <summary>Response</summary>
                <pre>${JSON.stringify(responseData, null, 2)}</pre>
            </details>
        </div>
    `;
    
    logElement.insertBefore(logEntry, logElement.firstChild);
}

// Limpar log
function clearLog() {
    document.getElementById('request-log').innerHTML = '';
}

// Atualizar JSON preview
function updateJsonPreview(formId, previewId) {
    const form = document.getElementById(formId);
    const preview = document.getElementById(previewId);
    const formData = new FormData(form);
    const data = {};
    
    for (let [key, value] of formData.entries()) {
        data[key] = value;
    }
    
    preview.textContent = JSON.stringify(data, null, 2);
}

// Exibir resposta
function displayResponse(responseId, result) {
    const responseElement = document.getElementById(responseId);
    
    if (result.success) {
        responseElement.innerHTML = `
            <div class="response-success">
                <h4>✅ Sucesso (${result.status})</h4>
                <pre>${JSON.stringify(result.data, null, 2)}</pre>
            </div>
        `;
    } else {
        responseElement.innerHTML = `
            <div class="response-error">
                <h4>❌ Erro (${result.status})</h4>
                <pre>${JSON.stringify(result.data, null, 2)}</pre>
            </div>
        `;
    }
}

// Salvar tokens após login
function saveTokens(jwt, refreshToken) {
    currentJWT = jwt;
    currentRefreshToken = refreshToken;
    
    // Atualizar campos de token
    document.getElementById('logout-token').value = `Bearer ${jwt}`;
    document.getElementById('status-token').value = `Bearer ${jwt}`;
    document.getElementById('history-token').value = `Bearer ${jwt}`;
    document.getElementById('logout-all-token').value = `Bearer ${jwt}`;
    
    // Mostrar display de tokens
    const tokenDisplay = document.getElementById('token-display');
    tokenDisplay.style.display = 'block';
    document.getElementById('jwt-token').textContent = jwt;
    document.getElementById('refresh-token').textContent = refreshToken;
    
    // Atualizar status de autenticação
    updateAuthStatus(true);
}

// Atualizar status de autenticação
function updateAuthStatus(isAuthenticated) {
    const authStatus = document.getElementById('auth-status');
    if (isAuthenticated) {
        authStatus.innerHTML = `
            <div class="auth-status-authenticated">
                <span class="status-indicator status-valid"></span>
                <strong>Autenticado</strong> - Tokens válidos disponíveis
            </div>
        `;
    } else {
        authStatus.innerHTML = `
            <div class="auth-status-not-authenticated">
                <span class="status-indicator status-invalid"></span>
                <strong>Não autenticado</strong> - Faça login para acessar funcionalidades protegidas
            </div>
        `;
    }
}

// Event Listeners para formulários
document.addEventListener('DOMContentLoaded', function() {
    // Verificar status do servidor
    checkServerStatus();
    
    // Registrar
    document.getElementById('register-form').addEventListener('submit', async function(e) {
        e.preventDefault();
        updateJsonPreview('register-form', 'register-json');
        
        const formData = new FormData(this);
        const data = Object.fromEntries(formData);
        
        const result = await makeRequest('/auth/register', 'POST', data);
        displayResponse('register-response', result);
    });
    
    // Login
    document.getElementById('login-form').addEventListener('submit', async function(e) {
        e.preventDefault();
        updateJsonPreview('login-form', 'login-json');
        
        const formData = new FormData(this);
        const data = Object.fromEntries(formData);
        
        const result = await makeRequest('/auth/login', 'POST', data);
        displayResponse('login-response', result);
        
        if (result.success && result.data.token && result.data.refreshToken) {
            saveTokens(result.data.token, result.data.refreshToken);
        }
    });
    
    // Refresh Token
    document.getElementById('refresh-token-form').addEventListener('submit', async function(e) {
        e.preventDefault();
        updateJsonPreview('refresh-token-form', 'refresh-token-json');
        
        const formData = new FormData(this);
        const data = Object.fromEntries(formData);
        
        const result = await makeRequest('/auth/refresh-token', 'POST', data);
        displayResponse('refresh-token-response', result);
        
        if (result.success && result.data.token && result.data.refreshToken) {
            saveTokens(result.data.token, result.data.refreshToken);
        }
    });
    
    // Verificar Email
    document.getElementById('verify-email-form').addEventListener('submit', async function(e) {
        e.preventDefault();
        
        const formData = new FormData(this);
        const data = Object.fromEntries(formData);
        
        const result = await makeRequest('/auth/verify-email', 'POST', data);
        displayResponse('email-verification-response', result);
    });
    
    // Reenviar Verificação
    document.getElementById('resend-verification-form').addEventListener('submit', async function(e) {
        e.preventDefault();
        
        const formData = new FormData(this);
        const data = Object.fromEntries(formData);
        
        const result = await makeRequest('/auth/resend-verification', 'POST', data);
        displayResponse('email-verification-response', result);
    });
    
    // Solicitar Reset de Senha
    document.getElementById('request-password-reset-form').addEventListener('submit', async function(e) {
        e.preventDefault();
        
        const formData = new FormData(this);
        const data = Object.fromEntries(formData);
        
        const result = await makeRequest('/auth/request-password-reset', 'POST', data);
        displayResponse('password-reset-response', result);
    });
    
    // Resetar Senha
    document.getElementById('reset-password-form').addEventListener('submit', async function(e) {
        e.preventDefault();
        
        const formData = new FormData(this);
        const data = Object.fromEntries(formData);
        
        const result = await makeRequest('/auth/reset-password', 'POST', data);
        displayResponse('password-reset-response', result);
    });
});

// Funções para botões de ação
async function checkTokenStatus() {
    if (!currentJWT) {
        alert('Nenhum token disponível. Faça login primeiro.');
        return;
    }
    
    const result = await makeRequest('/auth/token-status', 'GET', null, true);
    displayResponse('token-status-response', result);
}

async function refreshToken() {
    if (!currentRefreshToken) {
        alert('Nenhum refresh token disponível. Faça login primeiro.');
        return;
    }
    
    const result = await makeRequest('/auth/refresh-token', 'POST', { refreshToken: currentRefreshToken });
    displayResponse('refresh-token-response', result);
    
    if (result.success && result.data.token && result.data.refreshToken) {
        saveTokens(result.data.token, result.data.refreshToken);
        alert('Token renovado com sucesso!');
    }
}

async function logout() {
    if (!currentJWT) {
        alert('Nenhum token disponível.');
        return;
    }
    
    const result = await makeRequest('/auth/logout', 'POST', null, true);
    displayResponse('logout-response', result);
    
    if (result.success) {
        // Limpar tokens
        currentJWT = null;
        currentRefreshToken = null;
        document.getElementById('token-display').style.display = 'none';
        updateAuthStatus(false);
        alert('Logout realizado com sucesso!');
    }
}

async function getLoginHistory() {
    if (!currentJWT) {
        alert('Nenhum token disponível. Faça login primeiro.');
        return;
    }
    
    const result = await makeRequest('/auth/login-history', 'GET', null, true);
    displayResponse('login-history-response', result);
    
    if (result.success && result.data) {
        // Exibir histórico de forma mais legível
        const historyHtml = result.data.map(entry => `
            <div class="history-item">
                <div class="history-status ${entry.status.toLowerCase()}">${entry.status}</div>
                <div>${entry.type} - ${new Date(entry.timestamp).toLocaleString()}</div>
                <div>IP: ${entry.ipAddress}</div>
                ${entry.failureReason ? `<div>Motivo: ${entry.failureReason}</div>` : ''}
            </div>
        `).join('');
        
        document.getElementById('login-history-response').innerHTML = `
            <div class="response-success">
                <h4>✅ Histórico de Login</h4>
                <div class="login-history">${historyHtml}</div>
            </div>
        `;
    }
}

async function logoutAllDevices() {
    if (!currentJWT) {
        alert('Nenhum token disponível.');
        return;
    }
    
    if (!confirm('Tem certeza que deseja fazer logout de todos os dispositivos? Esta ação não pode ser desfeita.')) {
        return;
    }
    
    const result = await makeRequest('/auth/logout-all-devices', 'POST', null, true);
    displayResponse('logout-all-response', result);
    
    if (result.success) {
        // Limpar tokens
        currentJWT = null;
        currentRefreshToken = null;
        document.getElementById('token-display').style.display = 'none';
        updateAuthStatus(false);
        alert('Logout de todos os dispositivos realizado com sucesso!');
    }
}

// Função para iniciar login com Google
function initiateGoogleLogin() {
    // Redirecionar para o endpoint OAuth2 do Spring Security
    window.location.href = `${BASE_URL}/oauth2/authorization/google`;
}

// Verificar se veio do Google OAuth
function checkOAuthCallback() {
    const urlParams = new URLSearchParams(window.location.search);
    const success = urlParams.get('success');
    const error = urlParams.get('error');
    
    if (success === 'true') {
        // Login bem-sucedido - os tokens já foram salvos pelo backend
        document.getElementById('google-oauth-response').innerHTML = `
            <div class="response-success">
                <h4>✅ Login com Google realizado com sucesso!</h4>
                <p>Você foi redirecionado de volta. Verifique o status de autenticação acima.</p>
            </div>
        `;
        
        // Limpar parâmetros da URL
        window.history.replaceState({}, document.title, window.location.pathname);
    } else if (error) {
        document.getElementById('google-oauth-response').innerHTML = `
            <div class="response-error">
                <h4>❌ Erro no login com Google</h4>
                <p>Erro: ${error}</p>
            </div>
        `;
        
        // Limpar parâmetros da URL
        window.history.replaceState({}, document.title, window.location.pathname);
    }
}

// Inicializar status de autenticação
updateAuthStatus(false);

// Verificar callback do OAuth2
checkOAuthCallback();
