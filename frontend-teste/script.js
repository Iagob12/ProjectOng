// Configuração da API
const API_BASE_URL = 'http://localhost:8080';

// Estado da aplicação
let currentEndpoint = 'register';
let currentUser = null;
let currentToken = null;

// Configurações de segurança
const SECURITY_CONFIG = {
    TOKEN_STORAGE_KEY: 'auth_token',
    USER_STORAGE_KEY: 'user_info',
    TOKEN_EXPIRY_BUFFER: 5 * 60 * 1000, // 5 minutos antes da expiração
};

// Inicialização com proteção contra CSP
document.addEventListener('DOMContentLoaded', function() {
    try {
        // Detectar problemas de extensões
        detectExtensionProblems();
        
        initializeApp();
        setupEventListeners();
        checkServerStatus();
    } catch (error) {
        console.error('Erro na inicialização:', error);
        showExtensionWarning();
        showGlobalStatus('⚠️ Erro de inicialização. Use a versão segura da interface.', 'error');
    }
});

// Detectar problemas com extensões
function detectExtensionProblems() {
    let hasProblems = false;
    
    // Verificar extensões Chrome
    if (window.chrome && window.chrome.runtime) {
        console.warn('Extensões do Chrome detectadas');
        hasProblems = true;
    }
    
    // Verificar se há scripts injetados por extensões
    const scripts = document.querySelectorAll('script[src*="extension"]');
    if (scripts.length > 0) {
        console.warn('Scripts de extensão detectados');
        hasProblems = true;
    }
    
    // Detectar erros de CSP relacionados a fontes
    window.addEventListener('securitypolicyviolation', function(e) {
        if (e.violatedDirective === 'font-src' || e.blockedURI.includes('fonts.gstatic.com')) {
            console.warn('Erro de CSP detectado para fontes:', e.blockedURI);
            showExtensionWarning();
            hasProblems = true;
        }
    });
    
    // Verificar erros TrustedScript no console
    const originalError = console.error;
    console.error = function(...args) {
        if (args.some(arg => typeof arg === 'string' && arg.includes('TrustedScript'))) {
            showExtensionWarning();
        }
        originalError.apply(console, args);
    };
    
    if (hasProblems) {
        setTimeout(showExtensionWarning, 2000); // Mostrar após 2 segundos
    }
}

// Mostrar aviso sobre extensões
function showExtensionWarning() {
    const warningElement = document.getElementById('extension-warning');
    if (warningElement) {
        warningElement.style.display = 'block';
        
        // Scroll suave para o aviso
        setTimeout(() => {
            warningElement.scrollIntoView({ 
                behavior: 'smooth', 
                block: 'center' 
            });
        }, 500);
    }
}

function initializeApp() {
    showEndpoint('register');
    loadStoredAuth();
    processOAuth2Return(); // Processar retorno OAuth2 se houver
    logRequest('info', 'Interface de validação inicializada');
}

// Funções de segurança para tokens
function sanitizeInput(input) {
    if (typeof input !== 'string') return input;
    return input.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
                .replace(/javascript:/gi, '')
                .replace(/on\w+\s*=/gi, '');
}

function isTokenExpired(token) {
    if (!token) return true;
    
    try {
        const payload = JSON.parse(atob(token.split('.')[1]));
        const now = Date.now() / 1000;
        return payload.exp < (now + SECURITY_CONFIG.TOKEN_EXPIRY_BUFFER / 1000);
    } catch (e) {
        return true;
    }
}

function secureStorage() {
    return {
        setItem: function(key, value) {
            try {
                // Usar sessionStorage em vez de localStorage para maior segurança
                sessionStorage.setItem(key, value);
            } catch (e) {
                console.warn('Falha ao armazenar dados de forma segura');
            }
        },
        getItem: function(key) {
            try {
                return sessionStorage.getItem(key);
            } catch (e) {
                return null;
            }
        },
        removeItem: function(key) {
            try {
                sessionStorage.removeItem(key);
            } catch (e) {
                console.warn('Falha ao remover dados seguros');
            }
        }
    };
}

function loadStoredAuth() {
    const storage = secureStorage();
    const savedToken = storage.getItem(SECURITY_CONFIG.TOKEN_STORAGE_KEY);
    const savedUser = storage.getItem(SECURITY_CONFIG.USER_STORAGE_KEY);
    
    if (savedToken && savedUser && !isTokenExpired(savedToken)) {
        currentToken = savedToken;
        currentUser = JSON.parse(savedUser);
        updateUserInterface();
    } else {
        // Limpar dados expirados
        clearStoredAuth();
    }
}

function saveAuth(token, user) {
    const storage = secureStorage();
    currentToken = token;
    currentUser = user;
    
    storage.setItem(SECURITY_CONFIG.TOKEN_STORAGE_KEY, token);
    storage.setItem(SECURITY_CONFIG.USER_STORAGE_KEY, JSON.stringify(user));
    
    updateUserInterface();
}

function clearStoredAuth() {
    const storage = secureStorage();
    storage.removeItem(SECURITY_CONFIG.TOKEN_STORAGE_KEY);
    storage.removeItem(SECURITY_CONFIG.USER_STORAGE_KEY);
    
    currentToken = null;
    currentUser = null;
    updateUserInterface();
}

function updateUserInterface() {
    const statusElement = document.getElementById('auth-status');
    if (!statusElement) return;
    
    try {
        if (currentUser && currentToken && !isTokenExpired(currentToken)) {
            // Usar createTextNode para evitar problemas de TrustedScript
            const authDiv = document.createElement('div');
            authDiv.className = 'auth-info';
            
            const statusText = document.createTextNode(`🔐 Autenticado: ${currentUser.email} (${currentUser.role}) `);
            authDiv.appendChild(statusText);
            
            const logoutBtn = document.createElement('button');
            logoutBtn.className = 'logout-btn';
            logoutBtn.textContent = 'Logout';
            logoutBtn.onclick = logout;
            authDiv.appendChild(logoutBtn);
            
            statusElement.innerHTML = '';
            statusElement.appendChild(authDiv);
        } else {
            const authDiv = document.createElement('div');
            authDiv.className = 'auth-info';
            authDiv.textContent = '🔓 Não autenticado';
            
            statusElement.innerHTML = '';
            statusElement.appendChild(authDiv);
        }
    } catch (error) {
        console.error('Erro ao atualizar interface:', error);
        // Fallback seguro
        statusElement.textContent = '🔓 Status de autenticação';
    }
}

function logout() {
    clearStoredAuth();
    logRequest('info', 'Logout realizado com sucesso');
}

// Função para iniciar Google Login automatizado
function initiateGoogleLogin() {
    logRequest('info', 'Iniciando Google OAuth2 Login automatizado...');
    
    try {
        // Mostrar status de carregamento de forma segura
        const responseElement = document.getElementById('google-oauth-response');
        if (responseElement) {
            // Criar elementos de forma segura para evitar TrustedScript
            const loadingDiv = document.createElement('div');
            loadingDiv.className = 'loading-status';
            
            const spinner = document.createElement('span');
            spinner.className = 'loading-spinner';
            spinner.textContent = '⏳';
            
            const title = document.createElement('strong');
            title.textContent = 'Redirecionando para Google...';
            
            const description = document.createElement('p');
            description.textContent = 'Você será redirecionado para fazer login com sua conta Google.';
            
            loadingDiv.appendChild(spinner);
            loadingDiv.appendChild(title);
            loadingDiv.appendChild(description);
            
            responseElement.innerHTML = '';
            responseElement.appendChild(loadingDiv);
        }
        
        // Redirecionar para o endpoint OAuth2 do Spring Security
        setTimeout(() => {
            window.location.href = `${API_BASE_URL}/oauth2/authorization/google`;
        }, 500); // Pequeno delay para mostrar o loading
        
    } catch (error) {
        console.error('Erro ao iniciar Google Login:', error);
        showGlobalStatus('⚠️ Erro ao iniciar Google Login. Tente recarregar a página.', 'error');
    }
}

// Função para processar retorno do OAuth2
function processOAuth2Return() {
    const urlParams = new URLSearchParams(window.location.search);
    const token = urlParams.get('token');
    const email = urlParams.get('email');
    const role = urlParams.get('role');
    const error = urlParams.get('error');
    
    if (error) {
        displayResponse('google-oauth-response', {
            success: false,
            error: error,
            duration: 0
        });
        logRequest('error', `Erro no Google OAuth2: ${error}`);
        return;
    }
    
    if (token && email && role) {
        // Salvar autenticação
        const user = { email, role };
        saveAuth(token, user);
        
        // Mostrar sucesso
        displayResponse('google-oauth-response', {
            success: true,
            data: { token, email, role },
            message: 'Google Login realizado com sucesso!',
            duration: 0
        });
        
        logRequest('success', `Google OAuth2 Login bem-sucedido: ${email}`);
        
        // Mostrar endpoint do Google OAuth2
        showEndpoint('google-oauth');
        
        // Limpar parâmetros da URL
        window.history.replaceState({}, document.title, window.location.pathname);
    }
}

function setupEventListeners() {
    // Formulários
    document.getElementById('register-form').addEventListener('submit', handleRegister);
    document.getElementById('login-form').addEventListener('submit', handleLogin);
    document.getElementById('social-login-form').addEventListener('submit', handleSocialLogin);
    document.getElementById('request-otp-form').addEventListener('submit', handleRequestOTP);
    document.getElementById('login-otp-form').addEventListener('submit', handleLoginOTP);
    document.getElementById('test-email-form').addEventListener('submit', handleTestEmail);
    
    // Atualização de JSON preview em tempo real
    setupJSONPreview('register-form', 'register-json');
    setupJSONPreview('login-form', 'login-json');
    setupJSONPreview('social-login-form', 'social-login-json');
    setupJSONPreview('request-otp-form', 'request-otp-json');
    setupJSONPreview('login-otp-form', 'login-otp-json');
    setupJSONPreview('test-email-form', 'test-email-json');
}

// Verificar status do servidor
async function checkServerStatus() {
    const statusElement = document.getElementById('server-status');
    
    try {
        // Usar endpoint GET simples para verificação
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 5000); // 5 segundos timeout
        
        const response = await fetch(`${API_BASE_URL}/test/status`, {
            method: 'GET',
            headers: { 
                'Accept': 'application/json'
            },
            signal: controller.signal
        });
        
        clearTimeout(timeoutId);
        
        if (response.ok) {
            statusElement.textContent = '🟢 Servidor Online';
            statusElement.className = 'online';
            logRequest('success', `Servidor back-end está online (Status: ${response.status})`);
        } else {
            throw new Error(`Status HTTP: ${response.status}`);
        }
    } catch (error) {
        statusElement.textContent = '🔴 Servidor Offline';
        statusElement.className = 'offline';
        
        if (error.name === 'AbortError') {
            logRequest('error', 'Servidor back-end não respondeu em 5 segundos (timeout)');
        } else if (error.message.includes('CORS')) {
            logRequest('error', 'Erro de CORS - Verifique a configuração do servidor');
            showGlobalStatus('⚠️ Erro de CORS. Reinicie o servidor back-end após as correções.', 'error');
        } else {
            logRequest('error', `Servidor back-end não está respondendo: ${error.message}`);
            showGlobalStatus('⚠️ Servidor back-end não está acessível. Verifique se está rodando em http://localhost:8080', 'error');
        }
    }
}

// Navegação entre endpoints
function showEndpoint(endpointName, buttonElement = null) {
    // Esconder todas as seções
    const sections = document.querySelectorAll('.endpoint-section');
    sections.forEach(section => section.style.display = 'none');
    
    // Remover classe active dos botões
    const buttons = document.querySelectorAll('.endpoint-btn');
    buttons.forEach(btn => btn.classList.remove('active'));
    
    // Mostrar seção selecionada
    const targetSection = document.getElementById(`${endpointName}-endpoint`);
    if (targetSection) {
        targetSection.style.display = 'block';
    } else {
        console.error(`Seção não encontrada: ${endpointName}-endpoint`);
        return;
    }
    
    // Ativar botão correspondente
    if (buttonElement) {
        buttonElement.classList.add('active');
    } else {
        // Encontrar o botão correto se não foi passado
        const targetButton = document.querySelector(`[onclick*="${endpointName}"]`);
        if (targetButton) {
            targetButton.classList.add('active');
        }
    }
    
    currentEndpoint = endpointName;
    logRequest('info', `Navegou para endpoint: ${endpointName}`);
}

// Configurar preview JSON em tempo real
function setupJSONPreview(formId, previewId) {
    const form = document.getElementById(formId);
    const preview = document.getElementById(previewId);
    
    function updatePreview() {
        const formData = new FormData(form);
        const jsonData = {};
        
        for (let [key, value] of formData.entries()) {
            if (value.trim() !== '') {
                jsonData[key] = value;
            }
        }
        
        preview.textContent = JSON.stringify(jsonData, null, 2);
    }
    
    // Atualizar preview quando campos mudarem
    const inputs = form.querySelectorAll('input, select, textarea');
    inputs.forEach(input => {
        input.addEventListener('input', updatePreview);
        input.addEventListener('change', updatePreview);
    });
    
    // Preview inicial
    updatePreview();
}

// Função genérica para chamadas de API
async function callAPI(endpoint, method, data) {
    const url = `${API_BASE_URL}${endpoint}`;
    const startTime = Date.now();
    
    try {
        logRequest('info', `${method} ${endpoint}`, data);
        
        // Configurar timeout e headers
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 10000); // 10 segundos timeout
        
        const response = await fetch(url, {
            method: method,
            headers: {
                'Content-Type': 'application/json',
                'Accept': 'application/json'
            },
            body: data ? JSON.stringify(data) : null,
            signal: controller.signal
        });
        
        clearTimeout(timeoutId);
        
        let responseData;
        const contentType = response.headers.get('content-type');
        
        if (contentType && contentType.includes('application/json')) {
            responseData = await response.json();
        } else {
            // Se não for JSON, tentar como texto
            const textData = await response.text();
            responseData = { message: textData || 'Resposta vazia do servidor' };
        }
        
        const duration = Date.now() - startTime;
        
        const result = {
            success: response.ok,
            status: response.status,
            data: responseData,
            duration: duration,
            headers: Object.fromEntries(response.headers.entries())
        };
        
        logRequest(
            response.ok ? 'success' : 'error',
            `${method} ${endpoint} - ${response.status} (${duration}ms)`,
            responseData
        );
        
        return result;
        
    } catch (error) {
        const duration = Date.now() - startTime;
        
        let errorMessage = error.message;
        if (error.name === 'AbortError') {
            errorMessage = 'Timeout - Servidor não respondeu em 10 segundos';
        } else if (error.name === 'TypeError' && error.message.includes('fetch')) {
            errorMessage = 'Erro de conexão - Verifique se o servidor está rodando';
        }
        
        logRequest('error', `${method} ${endpoint} - ${errorMessage} (${duration}ms)`, null);
        
        return {
            success: false,
            error: errorMessage,
            duration: duration,
            originalError: error.name
        };
    }
}

// Exibir resposta na interface
function displayResponse(responseId, result) {
    const responseElement = document.getElementById(responseId);
    
    if (result.success) {
        responseElement.innerHTML = `
            <div class="response-success">
                ✅ Status: ${result.status} | Tempo: ${result.duration}ms
            </div>
            <div class="response-json">${JSON.stringify(result.data, null, 2)}</div>
        `;
    } else {
        let errorDetails = '';
        
        if (result.status) {
            // Erro HTTP com resposta do servidor
            errorDetails = `
                <div class="response-error">
                    ❌ Status: ${result.status} | Tempo: ${result.duration}ms
                </div>
                <div class="response-json">${JSON.stringify(result.data, null, 2)}</div>
            `;
        } else {
            // Erro de rede/conexão
            errorDetails = `
                <div class="response-error">
                    🔌 Erro de Conexão | Tempo: ${result.duration}ms
                </div>
                <div class="response-json">
{
  "error": "${result.error}",
  "type": "${result.originalError || 'NetworkError'}",
  "suggestion": "Verifique se o servidor back-end está rodando em http://localhost:8080"
}</div>
            `;
        }
        
        responseElement.innerHTML = errorDetails;
    }
}

// Handlers dos formulários
async function handleRegister(e) {
    e.preventDefault();
    const formData = new FormData(e.target);
    const rawData = Object.fromEntries(formData.entries());
    
    // Sanitizar dados de entrada
    const data = {
        nome: sanitizeInput(rawData.nome),
        email: sanitizeInput(rawData.email),
        senha: rawData.senha, // Não sanitizar senha
        role: rawData.role || 'USUARIO'
    };
    
    // Validação preventiva
    if (!data.nome || !data.email || !data.senha) {
        displayResponse('register-response', {
            success: false,
            error: 'Campos obrigatórios não preenchidos',
            duration: 0
        });
        return;
    }
    
    const result = await callAPI('/auth/register', 'POST', data);
    displayResponse('register-response', result);
}

async function handleLogin(e) {
    e.preventDefault();
    const formData = new FormData(e.target);
    const rawData = Object.fromEntries(formData.entries());
    
    // Sanitizar dados de entrada
    const data = {
        email: sanitizeInput(rawData.email),
        senha: rawData.senha // Não sanitizar senha
    };
    
    // Validação preventiva
    if (!data.email || !data.senha) {
        displayResponse('login-response', {
            success: false,
            error: 'Email e senha são obrigatórios',
            duration: 0
        });
        return;
    }
    
    const result = await callAPI('/auth/login', 'POST', data);
    
    // Se login bem-sucedido, armazenar de forma segura
    if (result.success) {
        const user = {
            email: result.data.email,
            role: result.data.role
        };
        saveAuth(result.data.token, user);
        document.getElementById('login-form').reset();
        logRequest('success', `Login tradicional bem-sucedido: ${user.email}`);
    }
    
    displayResponse('login-response', result);
}

async function handleSocialLogin(e) {
    e.preventDefault();
    const formData = new FormData(e.target);
    const data = Object.fromEntries(formData.entries());
    
    // Validação preventiva
    if (!data.provider || !data.token) {
        displayResponse('social-login-response', {
            success: false,
            error: 'Provider e token são obrigatórios',
            duration: 0
        });
        return;
    }
    
    // Remover campos vazios
    Object.keys(data).forEach(key => {
        if (data[key] === '') delete data[key];
    });
    
    const result = await callAPI('/auth/social-login', 'POST', data);
    displayResponse('social-login-response', result);
}

async function handleRequestOTP(e) {
    e.preventDefault();
    const formData = new FormData(e.target);
    const data = Object.fromEntries(formData.entries());
    
    // Validação preventiva
    if (!data.email) {
        displayResponse('request-otp-response', {
            success: false,
            error: 'Email é obrigatório',
            duration: 0
        });
        return;
    }
    
    const result = await callAPI('/auth/request-otp', 'POST', data);
    displayResponse('request-otp-response', result);
}

async function handleLoginOTP(e) {
    e.preventDefault();
    const formData = new FormData(e.target);
    const data = Object.fromEntries(formData.entries());
    
    // Validação preventiva
    if (!data.email || !data.token) {
        displayResponse('login-otp-response', {
            success: false,
            error: 'Email e token são obrigatórios',
            duration: 0
        });
        return;
    }
    
    // Validar formato do token OTP (6 dígitos)
    if (!/^\d{6}$/.test(data.token)) {
        displayResponse('login-otp-response', {
            success: false,
            error: 'Token deve conter exatamente 6 dígitos',
            duration: 0
        });
        return;
    }
    
    const result = await callAPI('/auth/login-otp', 'POST', data);
    displayResponse('login-otp-response', result);
}

async function handleTestEmail(e) {
    e.preventDefault();
    const formData = new FormData(e.target);
    const data = Object.fromEntries(formData.entries());
    
    // Validação preventiva
    if (!data.email) {
        displayResponse('test-email-response', {
            success: false,
            error: 'Email é obrigatório',
            duration: 0
        });
        return;
    }
    
    const result = await callAPI('/test/email', 'POST', data);
    displayResponse('test-email-response', result);
}

// Função para alternar campos específicos do Facebook
function toggleSocialFields() {
    const provider = document.querySelector('select[name="provider"]').value;
    const facebookFields = document.getElementById('facebook-fields');
    
    if (provider === 'facebook') {
        facebookFields.style.display = 'block';
    } else {
        facebookFields.style.display = 'none';
    }
}

// Sistema de Log
function logRequest(type, message, data = null) {
    const logContainer = document.getElementById('request-log');
    const timestamp = new Date().toLocaleTimeString();
    
    const logEntry = document.createElement('div');
    logEntry.className = `log-entry ${type}`;
    
    let content = `
        <span class="log-timestamp">[${timestamp}]</span>
        <span class="log-message">${message}</span>
    `;
    
    if (data) {
        content += `<pre style="margin-top: 8px; font-size: 0.75rem;">${JSON.stringify(data, null, 2)}</pre>`;
    }
    
    logEntry.innerHTML = content;
    logContainer.appendChild(logEntry);
    
    // Auto-scroll para o final
    logContainer.scrollTop = logContainer.scrollHeight;
    
    // Limitar número de entradas (máximo 50)
    const entries = logContainer.querySelectorAll('.log-entry');
    if (entries.length > 50) {
        entries[0].remove();
    }
}

function clearLog() {
    document.getElementById('request-log').innerHTML = '';
    logRequest('info', 'Log limpo');
}

// Função para limpar todos os formulários
function clearAllForms() {
    const forms = document.querySelectorAll('.endpoint-form');
    forms.forEach(form => {
        form.reset();
        // Disparar evento para atualizar preview JSON
        const firstInput = form.querySelector('input, select, textarea');
        if (firstInput) {
            firstInput.dispatchEvent(new Event('input', { bubbles: true }));
        }
    });
    logRequest('info', 'Todos os formulários limpos');
}

// Adicionar botão de limpeza
document.addEventListener('DOMContentLoaded', function() {
    const button = document.createElement('button');
    button.innerHTML = '🧹 Limpar Formulários';
    button.className = 'test-btn';
    button.style.cssText = `
        position: fixed;
        bottom: 20px;
        right: 20px;
        z-index: 1000;
        width: auto;
        padding: 10px 15px;
        font-size: 0.8rem;
        border-radius: 20px;
        box-shadow: 0 4px 8px rgba(0,0,0,0.2);
        background: #6c757d;
    `;
    button.onclick = clearAllForms;
    document.body.appendChild(button);
});

// Atalhos de teclado
document.addEventListener('keydown', function(e) {
    // Ctrl + Enter para submeter formulário ativo
    if (e.ctrlKey && e.key === 'Enter') {
        e.preventDefault();
        const activeForm = document.querySelector(`#${currentEndpoint}-form`);
        if (activeForm) {
            const submitEvent = new Event('submit', { bubbles: true, cancelable: true });
            activeForm.dispatchEvent(submitEvent);
        }
    }
    
    // Ctrl + L para limpar formulários
    if (e.ctrlKey && e.key === 'l') {
        e.preventDefault();
        clearAllForms();
    }
});

// Exibir status global quando necessário
function showGlobalStatus(message, type) {
    const statusContainer = document.getElementById('global-status');
    statusContainer.textContent = message;
    statusContainer.className = `status-container show ${type}`;
    
    setTimeout(() => {
        statusContainer.classList.remove('show');
    }, 5000);
}