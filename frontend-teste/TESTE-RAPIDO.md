# 🚀 Guia de Teste Rápido - Sistema de Autenticação Avançado

## ⚡ Início Rápido

### 1. **Iniciar Backend**
```bash
# No terminal, navegue até o diretório do projeto
cd "C:\Users\bonde\Downloads\Back-end-dev-Thiago (2)\Back-end-dev-Thiago"

# Inicie o servidor Spring Boot
mvnw.cmd spring-boot:run
```

### 2. **Abrir Frontend**
Abra o arquivo: `frontend-teste/index-advanced.html` no seu navegador

## 🧪 Testes Recomendados

### **Teste 1: Cadastro com Validação**
1. **Endpoint**: `POST /auth/register`
2. **Dados de teste**:
   ```json
   {
     "nome": "João Silva",
     "email": "joao@exemplo.com",
     "senha": "MinhaSenh@123",
     "role": "USUARIO"
   }
   ```
3. **Observe**: Validação de email e força da senha em tempo real

### **Teste 2: Login e Refresh Tokens**
1. **Endpoint**: `POST /auth/login`
2. **Dados de teste**:
   ```json
   {
     "email": "joao@exemplo.com",
     "senha": "MinhaSenh@123"
   }
   ```
3. **Após login**: Teste os botões de ação:
   - 🔍 Verificar Status
   - 🔄 Renovar Token
   - 🚪 Logout

### **Teste 3: Histórico de Login**
1. **Endpoint**: `GET /auth/login-history`
2. **Clique**: "Obter Histórico"
3. **Observe**: Lista de tentativas de login com detalhes

### **Teste 4: Logout Avançado**
1. **Endpoint**: `POST /auth/logout-all-devices`
2. **Clique**: "Logout de Todos os Dispositivos"
3. **Confirme**: A ação
4. **Resultado**: Todos os tokens serão invalidados

### **Teste 5: Verificação de Email**
1. **Endpoint**: `📧 Email Verification`
2. **Reenviar Verificação**: Digite o email cadastrado
3. **Verificar Email**: Use o token recebido por email

### **Teste 6: Reset de Senha**
1. **Endpoint**: `🔑 Password Reset`
2. **Solicitar Reset**: Digite o email cadastrado
3. **Resetar Senha**: Use o token e nova senha

## 🔍 Validações para Testar

### **Senhas Fracas** (devem falhar):
- `123`
- `password`
- `abc`
- `123456`

### **Senhas Fortes** (devem passar):
- `MinhaSenh@123`
- `SecurePass2024!`
- `MyP@ssw0rd!`

### **Emails Inválidos** (devem falhar):
- `teste@`
- `@exemplo.com`
- `teste@mailinator.com` (domínio temporário)

### **Emails Válidos** (devem passar):
- `usuario@exemplo.com`
- `teste@gmail.com`
- `admin@empresa.com.br`

## 📊 Status Esperados

### **Servidor Online**
- Status: 🟢 Servidor online
- Cor: Verde

### **Login Bem-sucedido**
- Status: ✅ Sucesso (200)
- Tokens: JWT + Refresh Token exibidos
- Ações: Botões de ação habilitados

### **Token Válido**
- Status: ✅ Sucesso (200)
- Resposta: `{"valid": true, "email": "...", "role": "..."}`

### **Token Inválido**
- Status: ❌ Erro (401)
- Resposta: `{"message": "Token inválido ou expirado"}`

## 🐛 Problemas Comuns

### **Servidor Offline**
- **Sintoma**: 🔴 Servidor offline
- **Solução**: Verificar se o backend está rodando na porta 8080

### **Erro de CORS**
- **Sintoma**: Erro de CORS no console
- **Solução**: Verificar configuração CORS no backend

### **Token Expirado**
- **Sintoma**: Erro 401 em requisições autenticadas
- **Solução**: Fazer login novamente ou usar refresh token

### **Validação Falhando**
- **Sintoma**: Erro 400 com mensagem de validação
- **Solução**: Verificar dados de entrada conforme validações

## 🎯 Checklist de Testes

- [ ] Backend iniciado e online
- [ ] Frontend carregado sem erros
- [ ] Cadastro de usuário funcionando
- [ ] Validação de senha em tempo real
- [ ] Validação de email em tempo real
- [ ] Login retornando JWT + Refresh Token
- [ ] Verificação de status do token
- [ ] Renovação de token com refresh token
- [ ] Histórico de login funcionando
- [ ] Logout individual funcionando
- [ ] Logout de todos os dispositivos funcionando
- [ ] Verificação de email funcionando
- [ ] Reset de senha funcionando
- [ ] Log de requisições funcionando

## 🚀 Próximos Passos

Após testar todas as funcionalidades:

1. **Integração**: Use os endpoints em sua aplicação frontend
2. **Personalização**: Adapte as validações conforme necessário
3. **Produção**: Configure para ambiente de produção
4. **Monitoramento**: Implemente logs e métricas

**Sistema completo e funcional!** 🎉
