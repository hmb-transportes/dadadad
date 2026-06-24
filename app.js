// HMB Track - Lógica Principal do Aplicativo

// ==================== VARIÁVEIS GLOBAIS ====================
let currentRole = null;
let currentDeliveryId = null;
let forgotEmail = '';

// ==================== INICIALIZAÇÃO ====================
document.addEventListener('DOMContentLoaded', () => {
    // Mostrar splash screen por 3 segundos
    setTimeout(() => {
        const user = auth.currentUser;
        if (user) {
            // Usuário já autenticado, verificar papel
            checkUserRole(user.uid);
        } else {
            // Verificar se há sessão salva
            const savedRole = localStorage.getItem('userRole');
            if (savedRole) {
                showScreen('login-screen');
            } else {
                showScreen('home-screen');
            }
        }
    }, 3000);
    
    // Registrar Service Worker
    if ('serviceWorker' in navigator) {
        navigator.serviceWorker.register('sw.js')
            .then(registration => console.log('Service Worker registrado:', registration))
            .catch(error => console.log('Erro ao registrar Service Worker:', error));
    }
});

// ==================== NAVEGAÇÃO DE TELAS ====================
function showScreen(screenId) {
    // Esconder todas as telas
    document.querySelectorAll('.screen').forEach(screen => {
        screen.classList.remove('active');
    });
    
    // Mostrar a tela desejada
    const targetScreen = document.getElementById(screenId);
    if (targetScreen) {
        targetScreen.classList.add('active');
    }
}

// ==================== SELEÇÃO DE PAPEL ====================
function setRole(role) {
    currentRole = role;
    localStorage.setItem('selectedRole', role);
    
    // Mostrar campos específicos para cada papel
    if (role === 'driver') {
        document.getElementById('vehicle-group').style.display = 'block';
        document.getElementById('code-group').style.display = 'block';
    } else {
        document.getElementById('vehicle-group').style.display = 'none';
        document.getElementById('code-group').style.display = 'none';
    }
}

// ==================== ABAS DE LOGIN ====================
function switchTab(tab) {
    // Atualizar botões das abas
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.classList.remove('active');
        if (btn.dataset.tab === tab) {
            btn.classList.add('active');
        }
    });
    
    // Mostrar formulário correspondente
    document.querySelectorAll('.auth-form').forEach(form => {
        form.classList.remove('active');
    });
    
    document.getElementById(`${tab}-form`).classList.add('active');
}

// ==================== MOSTRAR/OCULTAR SENHA ====================
function togglePassword(inputId) {
    const input = document.getElementById(inputId);
    const button = input.nextElementSibling;
    
    if (input.type === 'password') {
        input.type = 'text';
        button.textContent = '🙈';
    } else {
        input.type = 'password';
        button.textContent = '👁';
    }
}

// ==================== LOGIN ====================
async function handleLogin() {
    const email = document.getElementById('login-email').value;
    const password = document.getElementById('login-password').value;
    
    if (!email || !password) {
        alert('Por favor, preencha todos os campos.');
        return;
    }
    
    try {
        const userCredential = await auth.signInWithEmailAndPassword(email, password);
        console.log('Login realizado com sucesso:', userCredential.user.uid);
    } catch (error) {
        console.error('Erro no login:', error);
        alert('Erro ao fazer login: ' + error.message);
    }
}

// ==================== REGISTRO ====================
async function handleRegister() {
    const name = document.getElementById('register-name').value;
    const email = document.getElementById('register-email').value;
    const password = document.getElementById('register-password').value;
    const vehicle = document.getElementById('register-vehicle').value;
    const code = document.getElementById('register-code').value;
    
    if (!name || !email || !password) {
        alert('Por favor, preencha todos os campos obrigatórios.');
        return;
    }
    
    if (password.length < 6) {
        alert('A senha deve ter pelo menos 6 caracteres.');
        return;
    }
    
    try {
        // Criar usuário no Firebase Auth
        const userCredential = await auth.createUserWithEmailAndPassword(email, password);
        const uid = userCredential.user.uid;
        
        // Definir papel do usuário
        const role = currentRole || 'driver';
        
        // Criar documento do usuário no Firestore
        const userData = {
            uid: uid,
            email: email,
            displayName: name,
            role: role,
            createdAt: new Date(),
            status: 'pending'
        };
        
        if (role === 'driver') {
            userData.vehicle = vehicle || '';
            
            // Se código fornecido, vincular à empresa
            if (code) {
                const empresaData = await getEmpresaByCode(db, code);
                if (empresaData) {
                    userData.empresaId = empresaData.id;
                    userData.empresaNome = empresaData.nomeEmpresa;
                    userData.adminUid = empresaData.adminUid;
                    userData.status = 'pending_approval';
                }
            }
        } else if (role === 'admin') {
            // Criar empresa para o administrador
            const empresaData = await createEmpresa(db, name, uid);
            userData.empresaId = empresaData.id;
            userData.empresaNome = empresaData.nomeEmpresa;
            userData.adminUid = uid;
            userData.status = 'approved';
        }
        
        await db.collection('users').doc(uid).set(userData);
        
        // Atualizar displayName no Firebase Auth
        await userCredential.user.updateProfile({ displayName: name });
        
        console.log('Registro realizado com sucesso:', uid);
        
    } catch (error) {
        console.error('Erro no registro:', error);
        alert('Erro ao criar conta: ' + error.message);
    }
}

// ==================== RECUPERAÇÃO DE SENHA ====================
async function sendForgotCode() {
    const email = document.getElementById('forgot-email').value;
    
    if (!email) {
        alert('Por favor, insira seu e-mail.');
        return;
    }
    
    forgotEmail = email;
    
    try {
        // Enviar e-mail de recuperação do Firebase
        await auth.sendPasswordResetEmail(email);
        
        // Simular código de 6 dígitos (em produção, usar sistema real)
        const code = Math.floor(100000 + Math.random() * 900000).toString();
        console.log('Código de recuperação (simulado):', code);
        alert(`Código enviado para ${email}. (Código simulado: ${code})`);
        
        // Avançar para próxima etapa
        document.getElementById('forgot-step-1').classList.remove('active');
        document.getElementById('forgot-step-2').classList.add('active');
        
    } catch (error) {
        console.error('Erro ao enviar código:', error);
        alert('Erro ao enviar código: ' + error.message);
    }
}

async function verifyForgotCode() {
    const code = document.getElementById('forgot-code').value;
    
    if (!code || code.length !== 6) {
        alert('Por favor, insira o código de 6 dígitos.');
        return;
    }
    
    // Em produção, verificar código real
    // Por enquanto, aceitar qualquer código de 6 dígitos
    document.getElementById('forgot-step-2').classList.remove('active');
    document.getElementById('forgot-step-3').classList.add('active');
}

async function resetPassword() {
    const newPassword = document.getElementById('new-password').value;
    
    if (!newPassword || newPassword.length < 6) {
        alert('A senha deve ter pelo menos 6 caracteres.');
        return;
    }
    
    try {
        // Em produção, atualizar senha via Firebase
        alert('Senha atualizada com sucesso! (Simulado)');
        
        // Voltar para tela de login
        showScreen('login-screen');
        
        // Resetar etapas
        document.getElementById('forgot-step-3').classList.remove('active');
        document.getElementById('forgot-step-1').classList.add('active');
        
    } catch (error) {
        console.error('Erro ao resetar senha:', error);
        alert('Erro ao atualizar senha: ' + error.message);
    }
}

// ==================== LOGOUT ====================
async function handleLogout() {
    try {
        await auth.signOut();
        
        // Limpar localStorage
        localStorage.removeItem('userRole');
        localStorage.removeItem('userData');
        localStorage.removeItem('selectedRole');
        
        // Voltar para tela home
        showScreen('home-screen');
        
        console.log('Logout realizado com sucesso');
    } catch (error) {
        console.error('Erro no logout:', error);
        alert('Erro ao fazer logout: ' + error.message);
    }
}

// ==================== TROCAR DE PAPEL ====================
async function switchRole() {
    const userData = JSON.parse(localStorage.getItem('userData') || '{}');
    const currentRole = userData.role;
    
    if (currentRole === 'driver') {
        // Verificar se usuário também é admin
        if (userData.adminUid === userData.uid) {
            showScreen('admin-screen');
            loadAdminData(userData.uid);
        } else {
            alert('Você não tem permissão para acessar o painel administrador.');
        }
    } else if (currentRole === 'admin') {
        showScreen('driver-screen');
        loadDriverData(userData.uid);
    }
}

// ==================== NAVEGAÇÃO DO MOTORISTA ====================
function showDriverSection(section) {
    // Atualizar navegação
    document.querySelectorAll('#driver-screen .nav-item').forEach(item => {
        item.classList.remove('active');
    });
    event.currentTarget.classList.add('active');
    
    // Mostrar seção correspondente
    document.querySelectorAll('.driver-section').forEach(sec => {
        sec.classList.remove('active');
    });
    document.getElementById(`driver-${section}`).classList.add('active');
}

// ==================== NAVEGAÇÃO DO ADMINISTRADOR ====================
function showAdminSection(section) {
    // Atualizar navegação
    document.querySelectorAll('#admin-screen .nav-item').forEach(item => {
        item.classList.remove('active');
    });
    event.currentTarget.classList.add('active');
    
    // Mostrar seção correspondente
    document.querySelectorAll('.admin-section').forEach(sec => {
        sec.classList.remove('active');
    });
    document.getElementById(`admin-${section}`).classList.add('active');
}

// ==================== VINCULAR EMPRESA ====================
async function linkToCompany() {
    const code = document.getElementById('link-company-code').value;
    const statusDiv = document.getElementById('link-status');
    
    if (!code) {
        statusDiv.className = 'link-status error';
        statusDiv.textContent = 'Por favor, insira o código da empresa.';
        return;
    }
    
    try {
        const uid = auth.currentUser?.uid;
        if (!uid) {
            throw new Error('Usuário não autenticado');
        }
        
        const empresaData = await getEmpresaByCode(db, code);
        
        if (!empresaData) {
            statusDiv.className = 'link-status error';
            statusDiv.textContent = 'Código de empresa inválido.';
            return;
        }
        
        // Verificar se já existe solicitação
        const existingRequest = await db.collection('solicitacoes')
            .where('driverUid', '==', uid)
            .where('empresaId', '==', empresaData.id)
            .where('status', '==', 'pending')
            .get();
        
        if (!existingRequest.empty) {
            statusDiv.className = 'link-status info';
            statusDiv.textContent = 'Você já tem uma solicitação pendente para esta empresa.';
            return;
        }
        
        // Criar solicitação de vinculação
        const userData = await db.collection('users').doc(uid).get();
        const userName = userData.data().displayName || 'Motorista';
        
        await db.collection('solicitacoes').add({
            driverUid: uid,
            driverName: userName,
            empresaId: empresaData.id,
            empresaNome: empresaData.nomeEmpresa,
            adminUid: empresaData.adminUid,
            status: 'pending',
            createdAt: new Date()
        });
        
        statusDiv.className = 'link-status success';
        statusDiv.textContent = 'Solicitação enviada com sucesso! Aguarde aprovação.';
        
    } catch (error) {
        console.error('Erro ao vincular empresa:', error);
        statusDiv.className = 'link-status error';
        statusDiv.textContent = 'Erro ao vincular empresa: ' + error.message;
    }
}

// ==================== APROVAR/REJEITAR SOLICITAÇÃO ====================
async function approveRequest(requestId, driverUid) {
    try {
        // Atualizar status da solicitação
        await db.collection('solicitacoes').doc(requestId).update({
            status: 'approved',
            approvedAt: new Date()
        });
        
        // Atualizar dados do motorista
        const requestDoc = await db.collection('solicitacoes').doc(requestId).get();
        const requestData = requestDoc.data();
        
        await db.collection('users').doc(driverUid).update({
            empresaId: requestData.empresaId,
            empresaNome: requestData.empresaNome,
            adminUid: requestData.adminUid,
            status: 'approved'
        });
        
        alert('Solicitação aprovada com sucesso!');
        loadPendingRequests(requestData.empresaId);
        loadApprovedDrivers(requestData.empresaId);
        
    } catch (error) {
        console.error('Erro ao aprovar solicitação:', error);
        alert('Erro ao aprovar solicitação: ' + error.message);
    }
}

async function rejectRequest(requestId, driverUid) {
    try {
        // Atualizar status da solicitação
        await db.collection('solicitacoes').doc(requestId).update({
            status: 'rejected',
            rejectedAt: new Date()
        });
        
        alert('Solicitação rejeitada com sucesso!');
        
        const requestDoc = await db.collection('solicitacoes').doc(requestId).get();
        const requestData = requestDoc.data();
        
        loadPendingRequests(requestData.empresaId);
        
    } catch (error) {
        console.error('Erro ao rejeitar solicitação:', error);
        alert('Erro ao rejeitar solicitação: ' + error.message);
    }
}

// ==================== CRIAR ENTREGA ====================
function showNewDeliveryModal() {
    document.getElementById('new-delivery-modal').classList.add('active');
}

function closeModal(modalId) {
    document.getElementById(modalId).classList.remove('active');
}

async function createDelivery() {
    const client = document.getElementById('delivery-client').value;
    const addr = document.getElementById('delivery-addr').value;
    const neighborhood = document.getElementById('delivery-neighborhood').value;
    const city = document.getElementById('delivery-city').value;
    const obs = document.getElementById('delivery-obs').value;
    const priority = document.getElementById('delivery-priority').value;
    
    if (!client || !addr) {
        alert('Por favor, preencha pelo menos o cliente e o endereço.');
        return;
    }
    
    try {
        const uid = auth.currentUser?.uid;
        if (!uid) {
            throw new Error('Usuário não autenticado');
        }
        
        const userData = await db.collection('users').doc(uid).get();
        const userDataObj = userData.data();
        
        const deliveryData = {
            client: client,
            addr: addr,
            street: addr,
            number: '',
            neighborhood: neighborhood || '',
            city: city || '',
            obs: obs || '',
            driverUid: uid,
            driver: userDataObj.displayName || 'Motorista',
            status: 'pending',
            priority: priority,
            adminCode: userDataObj.empresaId || '',
            createdAt: new Date(),
            updatedAt: new Date()
        };
        
        await db.collection('deliveries').add(deliveryData);
        
        alert('Entrega criada com sucesso!');
        closeModal('new-delivery-modal');
        
        // Limpar formulário
        document.getElementById('delivery-client').value = '';
        document.getElementById('delivery-addr').value = '';
        document.getElementById('delivery-neighborhood').value = '';
        document.getElementById('delivery-city').value = '';
        document.getElementById('delivery-obs').value = '';
        document.getElementById('delivery-priority').value = 'normal';
        
        // Recarregar entregas
        if (userDataObj.role === 'driver') {
            loadDriverData(uid);
        } else {
            loadAllDeliveries(userDataObj.empresaId);
        }
        
    } catch (error) {
        console.error('Erro ao criar entrega:', error);
        alert('Erro ao criar entrega: ' + error.message);
    }
}

// ==================== DETALHES DA ENTREGA ====================
function showDeliveryDetail(deliveryId, deliveryData) {
    currentDeliveryId = deliveryId;
    
    const contentDiv = document.getElementById('delivery-detail-content');
    
    contentDiv.innerHTML = `
        <div class="delivery-detail-info">
            <p><strong>Cliente:</strong> ${deliveryData.client || '--'}</p>
            <p><strong>Endereço:</strong> ${deliveryData.addr || '--'}</p>
            <p><strong>Bairro:</strong> ${deliveryData.neighborhood || '--'}</p>
            <p><strong>Cidade:</strong> ${deliveryData.city || '--'}</p>
            <p><strong>Observações:</strong> ${deliveryData.obs || '--'}</p>
            <p><strong>Prioridade:</strong> ${deliveryData.priority || 'normal'}</p>
            <p><strong>Motorista:</strong> ${deliveryData.driver || '--'}</p>
        </div>
    `;
    
    // Atualizar stepper
    updateStatusStepper(deliveryData.status);
    
    document.getElementById('delivery-detail-modal').classList.add('active');
}

function updateStatusStepper(currentStatus) {
    const steps = ['pending', 'in_route', 'at_client', 'delivered'];
    const currentIndex = steps.indexOf(currentStatus);
    
    document.querySelectorAll('.step').forEach((step, index) => {
        step.classList.remove('active', 'completed');
        
        if (index < currentIndex) {
            step.classList.add('completed');
        } else if (index === currentIndex) {
            step.classList.add('active');
        }
    });
}

// ==================== ATUALIZAR STATUS DA ENTREGA ====================
async function updateDeliveryStatus(newStatus) {
    if (!currentDeliveryId) {
        alert('Nenhuma entrega selecionada.');
        return;
    }
    
    try {
        const updateData = {
            status: newStatus,
            updatedAt: new Date()
        };
        
        if (newStatus === 'delivered') {
            updateData.finishedAt = new Date();
        }
        
        await db.collection('deliveries').doc(currentDeliveryId).update(updateData);
        
        alert('Status atualizado com sucesso!');
        closeModal('delivery-detail-modal');
        
        // Recarregar entregas
        const uid = auth.currentUser?.uid;
        if (uid) {
            loadDriverData(uid);
        }
        
    } catch (error) {
        console.error('Erro ao atualizar status:', error);
        alert('Erro ao atualizar status: ' + error.message);
    }
}

async function cancelDelivery() {
    if (!currentDeliveryId) {
        alert('Nenhuma entrega selecionada.');
        return;
    }
    
    if (!confirm('Tem certeza que deseja cancelar esta entrega?')) {
        return;
    }
    
    try {
        await db.collection('deliveries').doc(currentDeliveryId).update({
            status: 'cancelled',
            updatedAt: new Date()
        });
        
        alert('Entrega cancelada com sucesso!');
        closeModal('delivery-detail-modal');
        
        // Recarregar entregas
        const uid = auth.currentUser?.uid;
        if (uid) {
            loadDriverData(uid);
        }
        
    } catch (error) {
        console.error('Erro ao cancelar entrega:', error);
        alert('Erro ao cancelar entrega: ' + error.message);
    }
}

// ==================== FILTRAR ENTREGAS ====================
function filterDeliveries() {
    const filter = document.getElementById('delivery-filter').value;
    const cards = document.querySelectorAll('#all-deliveries .delivery-card');
    
    cards.forEach(card => {
        const statusSpan = card.querySelector('.delivery-status');
        const statusClass = statusSpan.className;
        
        if (filter === 'all') {
            card.style.display = 'block';
        } else if (statusClass.includes(`status-${filter}`)) {
            card.style.display = 'block';
        } else {
            card.style.display = 'none';
        }
    });
}

// ==================== COPIAR CÓDIGO DA EMPRESA ====================
function copyCompanyCode() {
    const code = document.getElementById('company-code-display').textContent;
    
    if (code && code !== '---') {
        navigator.clipboard.writeText(code).then(() => {
            alert('Código copiado para a área de transferência!');
        }).catch(err => {
            console.error('Erro ao copiar:', err);
            alert('Erro ao copiar código');
        });
    }
}

// ==================== FUNÇÕES AUXILIARES ====================
// As funções getEmpresaByCode, createEmpresa e generateCompanyCode
// estão definidas no arquivo empresa-codes.js

// ==================== LISTENERS PARA FECHAR MODAIS ====================
document.querySelectorAll('.modal').forEach(modal => {
    modal.addEventListener('click', (e) => {
        if (e.target === modal) {
            modal.classList.remove('active');
        }
    });
});

// ==================== PREVENIR COMPORTAMENTO PADRÃO EM FORMULÁRIOS ====================
document.querySelectorAll('form').forEach(form => {
    form.addEventListener('submit', (e) => {
        e.preventDefault();
    });
});
