# 🚀 Frontend Avançado - Sistema de Autenticação

## 📋 Visão Geral

Este frontend foi criado especificamente para testar todas as funcionalidades avançadas implementadas no backend do sistema de autenticação.

## 🎯 Funcionalidades Disponíveis

### 🔐 **Autenticação Básica**
- ✅ **Cadastro de usuários** com validação avançada
- ✅ **Login tradicional** com JWT + Refresh Token
- ✅ **Validação de senha em tempo real**
- ✅ **Validação de email robusta**

### 🔄 **Refresh Tokens**
- ✅ **Renovação automática** de JWT sem novo login
- ✅ **Gerenciamento de tokens** por dispositivo
- ✅ **Controle de expiração** e limpeza automática

### 🚪 **Logout Avançado**
- ✅ **Logout individual** com blacklist de token
- ✅ **Logout de todos os dispositivos**
- ✅ **Verificação de status** do token

### 📊 **Logs e Auditoria**
- ✅ **Histórico de login** completo
- ✅ **Rastreamento de dispositivos** e IPs
- ✅ **Status de tentativas** (sucesso/falha)

### 📧 **Verificação de Email**
- ✅ **Verificação de email** com token numérico
- ✅ **Reenvio de verificação**
- ✅ **Reset de senha** completo

## 🚀 Como Usar

### 1. **Iniciar o Backend**
```bash
cd "C:\Users\bonde\Downloads\Back-end-dev-Thiago (2)\Back-end-dev-Thiago"
mvnw.cmd spring-boot:run
```

### 2. **Abrir o Frontend**
Abra o arquivo: `frontend-teste/index-advanced.html`

### 3. **Testar Funcionalidades**

#### **Cadastro com Validação Avançada**
1. Vá para `POST /auth/register`
2. Digite um email - veja a validação em tempo real
3. Digite uma senha - veja a barra de força da senha
4. Clique em "Testar Endpoint"

#### **Login e Refresh Tokens**
1. Vá para `POST /auth/login`
2. Use as credenciais do usuário cadastrado
3. Após login bem-sucedido, veja os tokens JWT e Refresh Token
4. Use os botões de ação para testar:
   - 🔍 **Verificar Status** - Verifica se o token é válido
   - 🔄 **Renovar Token** - Usa refresh token para obter novo JWT
   - 🚪 **Logout** - Invalida o token atual

#### **Histórico de Login**
1. Após fazer login, vá para `GET /auth/login-history`
2. Clique em "Obter Histórico"
3. Veja todas as tentativas de login com detalhes

#### **Logout de Todos os Dispositivos**
1. Vá para `POST /auth/logout-all-devices`
2. Clique em "Logout de Todos os Dispositivos"
3. Confirme a ação
4. Todos os tokens serão invalidados

#### **Verificação de Email**
1. Vá para `📧 Email Verification`
2. Use "Reenviar Verificação" para enviar token
3. Use "Verificar Email" com o token recebido

#### **Reset de Senha**
1. Vá para `🔑 Password Reset`
2. Use "Solicitar Reset" para enviar token
3. Use "Resetar Senha" com token e nova senha

## 🎨 Interface

### **Status Visual**
- 🟢 **Verde** - Sucesso/Online
- 🔴 **Vermelho** - Erro/Offline
- 🟡 **Amarelo** - Aviso/Inesperado

### **Validação em Tempo Real**
- **Senha**: Barra de força colorida (vermelha → amarela → azul → verde)
- **Email**: Validação de formato e domínios temporários
- **Feedback**: Mensagens claras de erro/sucesso

### **Tokens**
- **JWT Token**: Token de acesso (vida curta)
- **Refresh Token**: Token de renovação (vida longa)
- **Exibição**: Tokens são mostrados de forma legível

## 🔧 Configuração

### **URL do Backend**
Por padrão: `http://localhost:8080`

Para alterar, edite a variável `BASE_URL` no arquivo `script-advanced.js`:

```javascript
const BASE_URL = 'http://localhost:8080'; // Altere aqui
```

### **CORS**
O backend está configurado para aceitar requisições do frontend local.

## 📊 Log de Requisições

Todas as requisições são logadas automaticamente com:
- **Método HTTP** e **Endpoint**
- **Status da resposta**
- **Timestamp**
- **Request/Response** completos

## 🛡️ Segurança

### **Content Security Policy**
O frontend usa CSP restritivo para bloquear extensões maliciosas.

### **Validação Client-Side**
- Senhas são validadas antes do envio
- Emails são verificados em tempo real
- Tokens são gerenciados de forma segura

## 🐛 Troubleshooting

### **Servidor Offline**
- Verifique se o backend está rodando na porta 8080
- Confirme que não há conflitos de porta

### **Erros de CORS**
- Verifique se o backend tem CORS configurado
- Confirme que a URL está correta

### **Tokens Inválidos**
- Faça logout e login novamente
- Verifique se os tokens não expiraram

## 📝 Exemplos de Uso

### **Fluxo Completo de Teste**
1. **Cadastrar** um novo usuário
2. **Fazer login** e obter tokens
3. **Verificar status** do token
4. **Renovar token** usando refresh token
5. **Ver histórico** de logins
6. **Fazer logout** de todos os dispositivos

### **Teste de Validações**
1. **Senha fraca**: Digite "123" e veja o feedback
2. **Email inválido**: Digite "teste@" e veja a validação
3. **Email temporário**: Use domínios como "mailinator.com"

## 🎉 Resultado Esperado

Com este frontend, você pode testar completamente:
- ✅ Todas as funcionalidades de autenticação
- ✅ Refresh tokens e renovação automática
- ✅ Logout avançado e blacklist
- ✅ Logs de auditoria e histórico
- ✅ Validações robustas de entrada
- ✅ Sistema completo de verificação de email
- ✅ Reset de senha com tokens seguros

**O sistema está pronto para uso em produção!** 🚀
