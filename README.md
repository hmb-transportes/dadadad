# HMB Track

Sistema inteligente de controle de motoristas e entregas em tempo real, desenvolvido como PWA (Progressive Web App) com suporte completo offline.

## 🎯 Funcionalidades

### Para Motoristas
- Cadastro e autenticação
- Vinculação a empresas via código
- Criação e gerenciamento de entregas
- Rastreamento GPS em tempo real
- Atualização de status de entregas
- Histórico de entregas concluídas

### Para Administradores
- Dashboard com estatísticas em tempo real
- Gestão de motoristas (aprovação/rejeição)
- Monitoramento de entregas
- Gráficos de desempenho
- Código de vinculação da empresa
- Mapa com localização dos motoristas

## 🚀 Tecnologias Utilizadas

- **Frontend**: HTML5, CSS3, JavaScript (ES6+)
- **Backend**: Firebase (Auth, Firestore)
- **PWA**: Service Worker, IndexedDB
- **Gráficos**: Chart.js
- **Hospedagem**: GitHub Pages (recomendado)

## 📋 Pré-requisitos

- Node.js (opcional, para desenvolvimento local)
- Conta no Firebase Console
- Editor de código (VS Code recomendado)

## 🔧 Configuração

### 1. Configurar Firebase

1. Acesse [Firebase Console](https://console.firebase.google.com/)
2. Crie um novo projeto
3. Ative os seguintes serviços:
   - **Authentication**: Email/Password
   - **Firestore Database**: Crie um banco de dados
4. Vá em Configurações do Projeto > Geral
5. Copie as credenciais do seu app web
6. Substitua as credenciais no arquivo `firebase-config.js`

```javascript
const firebaseConfig = {
    apiKey: "SUA_API_KEY",
    authDomain: "seu-projeto.firebaseapp.com",
    projectId: "seu-projeto",
    storageBucket: "seu-projeto.appspot.com",
    messagingSenderId: "SEU_SENDER_ID",
    appId: "SEU_APP_ID"
};
```

### 2. Configurar Firestore Security Rules

No Firebase Console, vá em Firestore Database > Regras e adicione:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Regras para usuários
    match /users/{userId} {
      allow read, write: if request.auth != null && 
        (request.auth.uid == userId || 
         get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == 'admin');
    }
    
    // Regras para empresas
    match /empresas/{empresaId} {
      allow read: if request.auth != null;
      allow write: if request.auth != null && 
        request.auth.uid == resource.data.adminUid;
    }
    
    // Regras para solicitações
    match /solicitacoes/{solicitacaoId} {
      allow read, write: if request.auth != null;
    }
    
    // Regras para entregas
    match /deliveries/{deliveryId} {
      allow read: if request.auth != null;
      allow write: if request.auth != null && 
        (request.auth.uid == resource.data.driverUid || 
         get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == 'admin');
    }
  }
}
```

### 3. Criar Ícones

O sistema precisa dos seguintes ícones para funcionar como PWA:

- `icon-152.png` (152x152 pixels)
- `icon-167.png` (167x167 pixels)
- `icon-180.png` (180x180 pixels)
- `icon-192.png` (192x192 pixels)
- `icon-512.png` (512x512 pixels)

Você pode usar ferramentas como [favicon.io](https://favicon.io/) ou [Canva](https://www.canva.com/) para criar os ícones.

## 📱 Instalação e Uso

### Desenvolvimento Local

1. Clone ou baixe este repositório
2. Abra o arquivo `index.html` em um navegador
3. Ou use um servidor local:

```bash
# Usando Python
python -m http.server 8000

# Usando Node.js (http-server)
npx http-server
```

4. Acesse `http://localhost:8000`

### Deploy em Produção

#### GitHub Pages

1. Faça upload do projeto para um repositório GitHub
2. Vá em Settings > Pages
3. Selecione a branch main e a pasta raiz
4. O site estará disponível em `https://seu-usuario.github.io/hmb-track`

#### Outras opções

- Netlify
- Vercel
- Firebase Hosting

## 🎨 Design System

### Paleta de Cores

- **Azul Principal**: #1e40af
- **Azul Secundário**: #1a56db
- **Azul Claro**: #76a9fa
- **Preto**: #0f172a
- **Cinza**: #1e293b, #334155, #475569
- **Verde**: #065f46 (sucesso)
- **Amarelo**: #b45309 (atenção)
- **Vermelho**: #991b1b (erro)

### Gradientes

- **Splash/Home**: 155deg de #0f172a → #1a3a6b → #1a56db
- **Login**: 155deg de #1e293b → #334155 → #475569
- **Botões Admin**: 135deg de var(--blue-600) → var(--blue-900)

## 📂 Estrutura do Projeto

```
hmb-track/
├── index.html              # Estrutura HTML principal
├── ui.css                  # Estilos e design system
├── app.js                  # Lógica principal do aplicativo
├── firebase-config.js      # Configuração Firebase
├── firebase-init.js        # Inicialização Firebase e auth
├── empresa-codes.js        # Sistema de códigos de vinculação
├── sw.js                   # Service Worker para PWA
├── manifest.json           # Manifesto PWA
├── empresas.json           # Dados de empresas (backup)
├── icon-152.png            # Ícone 152x152
├── icon-167.png            # Ícone 167x167
├── icon-180.png            # Ícone 180x180
├── icon-192.png            # Ícone 192x192
├── icon-512.png            # Ícone 512x512
└── README.md               # Este arquivo
```

## 🔐 Segurança

- Autenticação via Firebase Authentication
- Firestore Security Rules configurados
- Validação de formulários no frontend
- HTTPS obrigatório em produção
- Tokens de sessão gerenciados pelo Firebase

## 📱 PWA Features

- Instalação como app nativo (iOS/Android)
- Suporte offline com Service Worker
- Cache agressivo de recursos
- Splash screen personalizada
- Ícones Apple Touch
- Notificações push (configurável)

## 🔄 Fluxos de Usuário

### Fluxo Motorista

1. Splash Screen (3 segundos)
2. Home → Selecionar "Motorista"
3. Login/Cadastro
4. Vincular Empresa (opcional)
5. Dashboard Motorista
6. Criar/gerenciar entregas
7. GPS ativo durante jornada

### Fluxo Administrador

1. Splash Screen (3 segundos)
2. Home → Selecionar "Administrador"
3. Login/Cadastro
4. Empresa criada automaticamente
5. Dashboard Admin
6. Ver código da empresa
7. Aprovar motoristas
8. Monitorar entregas

## 🐛 Troubleshooting

### Service Worker não registra

- Verifique se está usando HTTPS ou localhost
- Limpe o cache do navegador
- Verifique o console para erros

### Firebase não conecta

- Verifique as credenciais no `firebase-config.js`
- Confirme que Authentication e Firestore estão ativados
- Verifique as regras de segurança do Firestore

### GPS não funciona

- Verifique as permissões de localização do navegador
- Use HTTPS (obrigatório para geolocalização)
- Verifique se o dispositivo tem GPS

## 📝 Firestore Collections

### users
```javascript
{
  uid: string,
  email: string,
  displayName: string,
  role: 'driver' | 'admin',
  empresaId: string,
  empresaNome: string,
  adminUid: string,
  vehicle: string,
  status: 'pending' | 'approved' | 'pending_approval',
  location: {
    latitude: number,
    longitude: number,
    timestamp: Date
  },
  onlineStatus: 'online' | 'offline',
  lastSeen: Date,
  createdAt: Date
}
```

### empresas
```javascript
{
  nomeEmpresa: string,
  adminUid: string,
  codigoVinculacao: string,
  createdAt: Date,
  updatedAt: Date
}
```

### solicitacoes
```javascript
{
  driverUid: string,
  driverName: string,
  empresaId: string,
  empresaNome: string,
  adminUid: string,
  status: 'pending' | 'approved' | 'rejected',
  createdAt: Date,
  approvedAt?: Date,
  rejectedAt?: Date
}
```

### deliveries
```javascript
{
  client: string,
  addr: string,
  street: string,
  number: string,
  neighborhood: string,
  city: string,
  obs: string,
  driverUid: string,
  driver: string,
  status: 'pending' | 'in_route' | 'at_client' | 'delivered' | 'cancelled',
  priority: 'normal' | 'high' | 'urgent',
  adminCode: string,
  createdAt: Date,
  updatedAt: Date,
  finishedAt?: Date
}
```

## 🤝 Contribuindo

Contribuições são bem-vindas! Sinta-se à vontade para:

1. Fazer fork do projeto
2. Criar uma branch para sua feature
3. Commit suas mudanças
4. Push para a branch
5. Abrir um Pull Request

## 📄 Licença

Este projeto está sob a licença MIT.

## 👥 Suporte

Para suporte, abra uma issue no repositório ou entre em contato com a equipe de desenvolvimento.

---

**Desenvolvido com ❤️ para HMB Track**
