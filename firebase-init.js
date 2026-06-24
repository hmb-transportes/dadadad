// Firebase Initialization and Authentication State Management

// Verificar estado de autenticação
auth.onAuthStateChanged((user) => {
    if (user) {
        // Usuário autenticado
        console.log('Usuário autenticado:', user.uid);
        
        // Carregar dados do usuário
        loadUserData(user.uid);
        
        // Verificar papel do usuário e redirecionar
        checkUserRole(user.uid);
    } else {
        // Usuário não autenticado
        console.log('Usuário não autenticado');
        
        // Verificar se há sessão salva
        const savedRole = localStorage.getItem('userRole');
        if (savedRole) {
            showScreen('login-screen');
        } else {
            showScreen('home-screen');
        }
    }
});

// Carregar dados do usuário
async function loadUserData(uid) {
    try {
        const userDoc = await db.collection('users').doc(uid).get();
        
        if (userDoc.exists) {
            const userData = userDoc.data();
            
            // Salvar dados no localStorage
            localStorage.setItem('userData', JSON.stringify(userData));
            
            // Atualizar UI com dados do usuário
            updateUIWithUserData(userData);
        }
    } catch (error) {
        console.error('Erro ao carregar dados do usuário:', error);
    }
}

// Verificar papel do usuário
async function checkUserRole(uid) {
    try {
        const userDoc = await db.collection('users').doc(uid).get();
        
        if (userDoc.exists) {
            const userData = userDoc.data();
            const role = userData.role;
            
            // Salvar papel no localStorage
            localStorage.setItem('userRole', role);
            
            // Redirecionar para a tela apropriada
            if (role === 'driver') {
                showScreen('driver-screen');
                loadDriverData(uid);
            } else if (role === 'admin') {
                showScreen('admin-screen');
                loadAdminData(uid);
            }
        }
    } catch (error) {
        console.error('Erro ao verificar papel do usuário:', error);
        showScreen('home-screen');
    }
}

// Atualizar UI com dados do usuário
function updateUIWithUserData(userData) {
    const role = userData.role;
    
    if (role === 'driver') {
        // Atualizar tela do motorista
        document.getElementById('driver-name-display').textContent = userData.displayName || 'Motorista';
        document.getElementById('hero-name').textContent = userData.displayName || 'Motorista';
        document.getElementById('hero-vehicle').textContent = `Veículo: ${userData.vehicle || '--'}`;
        document.getElementById('hero-company').textContent = userData.empresaNome || 'Sem empresa';
        document.getElementById('hero-avatar-text').textContent = (userData.displayName || 'M')[0].toUpperCase();
        
        // Atualizar perfil
        document.getElementById('profile-name').textContent = userData.displayName || '--';
        document.getElementById('profile-email').textContent = userData.email || '--';
        document.getElementById('profile-vehicle').textContent = userData.vehicle || '--';
        document.getElementById('profile-company').textContent = userData.empresaNome || '--';
        
        // Mostrar GPS card
        document.getElementById('gps-card').classList.add('active');
    } else if (role === 'admin') {
        // Atualizar tela do administrador
        document.getElementById('admin-profile-name').textContent = userData.displayName || '--';
        document.getElementById('admin-profile-email').textContent = userData.email || '--';
        document.getElementById('admin-profile-company').textContent = userData.empresaNome || '--';
        
        // Carregar código da empresa
        if (userData.empresaId) {
            loadCompanyCode(userData.empresaId);
        }
    }
}

// Carregar código da empresa
async function loadCompanyCode(empresaId) {
    try {
        const empresaDoc = await db.collection('empresas').doc(empresaId).get();
        
        if (empresaDoc.exists) {
            const empresaData = empresaDoc.data();
            document.getElementById('company-code-display').textContent = empresaData.codigoVinculacao || '---';
        }
    } catch (error) {
        console.error('Erro ao carregar código da empresa:', error);
    }
}

// Carregar dados do motorista
async function loadDriverData(uid) {
    try {
        // Carregar entregas pendentes
        const pendingQuery = db.collection('deliveries')
            .where('driverUid', '==', uid)
            .where('status', 'in', ['pending', 'in_route', 'at_client'])
            .orderBy('createdAt', 'desc');
        
        const pendingSnapshot = await pendingQuery.get();
        renderPendingDeliveries(pendingSnapshot);
        
        // Carregar entregas concluídas
        const completedQuery = db.collection('deliveries')
            .where('driverUid', '==', uid)
            .where('status', '==', 'delivered')
            .orderBy('finishedAt', 'desc')
            .limit(10);
        
        const completedSnapshot = await completedQuery.get();
        renderCompletedDeliveries(completedSnapshot);
        
        // Iniciar rastreamento GPS
        startGPSTracking();
    } catch (error) {
        console.error('Erro ao carregar dados do motorista:', error);
    }
}

// Carregar dados do administrador
async function loadAdminData(uid) {
    try {
        const userDoc = await db.collection('users').doc(uid).get();
        
        if (userDoc.exists) {
            const userData = userDoc.data();
            const empresaId = userData.empresaId;
            
            if (empresaId) {
                // Carregar estatísticas
                loadAdminStats(empresaId);
                
                // Carregar gráfico
                loadDeliveriesChart(empresaId);
                
                // Carregar motoristas conectados
                loadConnectedDrivers(empresaId);
                
                // Carregar solicitações pendentes
                loadPendingRequests(empresaId);
                
                // Carregar motoristas aprovados
                loadApprovedDrivers(empresaId);
                
                // Carregar todas as entregas
                loadAllDeliveries(empresaId);
            }
        }
    } catch (error) {
        console.error('Erro ao carregar dados do administrador:', error);
    }
}

// Carregar estatísticas do administrador
async function loadAdminStats(empresaId) {
    try {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        
        const statsQuery = db.collection('deliveries')
            .where('adminCode', '==', empresaId)
            .where('createdAt', '>=', today);
        
        const statsSnapshot = await statsQuery.get();
        
        let total = 0;
        let completed = 0;
        let inTransit = 0;
        let pending = 0;
        
        statsSnapshot.forEach(doc => {
            const data = doc.data();
            total++;
            
            if (data.status === 'delivered') completed++;
            else if (data.status === 'in_route' || data.status === 'at_client') inTransit++;
            else if (data.status === 'pending') pending++;
        });
        
        document.getElementById('stat-total').textContent = total;
        document.getElementById('stat-completed').textContent = completed;
        document.getElementById('stat-transit').textContent = inTransit;
        document.getElementById('stat-pending').textContent = pending;
    } catch (error) {
        console.error('Erro ao carregar estatísticas:', error);
    }
}

// Carregar gráfico de entregas
async function loadDeliveriesChart(empresaId) {
    try {
        const ctx = document.getElementById('deliveries-chart');
        if (!ctx) return;
        
        const last7Days = [];
        const deliveryCounts = [];
        
        for (let i = 6; i >= 0; i--) {
            const date = new Date();
            date.setDate(date.getDate() - i);
            date.setHours(0, 0, 0, 0);
            
            const nextDate = new Date(date);
            nextDate.setDate(nextDate.getDate() + 1);
            
            last7Days.push(date.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }));
            
            const query = db.collection('deliveries')
                .where('adminCode', '==', empresaId)
                .where('createdAt', '>=', date)
                .where('createdAt', '<', nextDate);
            
            const snapshot = await query.get();
            deliveryCounts.push(snapshot.size);
        }
        
        if (window.deliveriesChartInstance) {
            window.deliveriesChartInstance.destroy();
        }
        
        window.deliveriesChartInstance = new Chart(ctx, {
            type: 'line',
            data: {
                labels: last7Days,
                datasets: [{
                    label: 'Entregas',
                    data: deliveryCounts,
                    borderColor: '#1a56db',
                    backgroundColor: 'rgba(26, 86, 219, 0.1)',
                    fill: true,
                    tension: 0.4
                }]
            },
            options: {
                responsive: true,
                plugins: {
                    legend: {
                        display: false
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        ticks: {
                            color: '#94a3b8'
                        },
                        grid: {
                            color: '#334155'
                        }
                    },
                    x: {
                        ticks: {
                            color: '#94a3b8'
                        },
                        grid: {
                            color: '#334155'
                        }
                    }
                }
            }
        });
    } catch (error) {
        console.error('Erro ao carregar gráfico:', error);
    }
}

// Carregar motoristas conectados
async function loadConnectedDrivers(empresaId) {
    try {
        const driversQuery = db.collection('users')
            .where('empresaId', '==', empresaId)
            .where('role', '==', 'driver');
        
        const driversSnapshot = await driversQuery.get();
        
        const container = document.getElementById('connected-drivers');
        container.innerHTML = '';
        
        if (driversSnapshot.empty) {
            container.innerHTML = '<p class="empty-state">Nenhum motorista conectado</p>';
            return;
        }
        
        driversSnapshot.forEach(doc => {
            const driverData = doc.data();
            const isOnline = driverData.onlineStatus === 'online';
            
            const driverItem = document.createElement('div');
            driverItem.className = 'driver-item';
            driverItem.innerHTML = `
                <div class="driver-info">
                    <div class="driver-avatar-small">${(driverData.displayName || 'M')[0].toUpperCase()}</div>
                    <span class="driver-name">${driverData.displayName || 'Motorista'}</span>
                </div>
                <span class="driver-status ${isOnline ? 'online' : 'offline'}">${isOnline ? '🟢 Online' : '🔴 Offline'}</span>
            `;
            
            container.appendChild(driverItem);
        });
    } catch (error) {
        console.error('Erro ao carregar motoristas conectados:', error);
    }
}

// Carregar solicitações pendentes
async function loadPendingRequests(empresaId) {
    try {
        const requestsQuery = db.collection('solicitacoes')
            .where('empresaId', '==', empresaId)
            .where('status', '==', 'pending')
            .orderBy('createdAt', 'desc');
        
        const requestsSnapshot = await requestsQuery.get();
        
        const container = document.getElementById('pending-requests');
        container.innerHTML = '';
        
        if (requestsSnapshot.empty) {
            container.innerHTML = '<p class="empty-state">Nenhuma solicitação pendente</p>';
            return;
        }
        
        requestsSnapshot.forEach(doc => {
            const requestData = doc.data();
            
            const requestCard = document.createElement('div');
            requestCard.className = 'request-card';
            requestCard.innerHTML = `
                <div>
                    <strong>${requestData.driverName || 'Motorista'}</strong>
                    <p style="color: #94a3b8; font-size: 14px; margin-top: 4px;">Solicita vinculação à empresa</p>
                </div>
                <div class="request-actions">
                    <button class="approve-btn" onclick="approveRequest('${doc.id}', '${requestData.driverUid}')">✓ Aprovar</button>
                    <button class="reject-btn" onclick="rejectRequest('${doc.id}', '${requestData.driverUid}')">✗ Rejeitar</button>
                </div>
            `;
            
            container.appendChild(requestCard);
        });
    } catch (error) {
        console.error('Erro ao carregar solicitações pendentes:', error);
    }
}

// Carregar motoristas aprovados
async function loadApprovedDrivers(empresaId) {
    try {
        const driversQuery = db.collection('users')
            .where('empresaId', '==', empresaId)
            .where('role', '==', 'driver')
            .where('status', '==', 'approved');
        
        const driversSnapshot = await driversQuery.get();
        
        const container = document.getElementById('approved-drivers');
        container.innerHTML = '';
        
        if (driversSnapshot.empty) {
            container.innerHTML = '<p class="empty-state">Nenhum motorista aprovado</p>';
            return;
        }
        
        driversSnapshot.forEach(doc => {
            const driverData = doc.data();
            const isOnline = driverData.onlineStatus === 'online';
            
            const driverItem = document.createElement('div');
            driverItem.className = 'driver-item';
            driverItem.innerHTML = `
                <div class="driver-info">
                    <div class="driver-avatar-small">${(driverData.displayName || 'M')[0].toUpperCase()}</div>
                    <span class="driver-name">${driverData.displayName || 'Motorista'}</span>
                </div>
                <span class="driver-status ${isOnline ? 'online' : 'offline'}">${isOnline ? '🟢 Online' : '🔴 Offline'}</span>
            `;
            
            container.appendChild(driverItem);
        });
    } catch (error) {
        console.error('Erro ao carregar motoristas aprovados:', error);
    }
}

// Carregar todas as entregas
async function loadAllDeliveries(empresaId) {
    try {
        const deliveriesQuery = db.collection('deliveries')
            .where('adminCode', '==', empresaId)
            .orderBy('createdAt', 'desc')
            .limit(50);
        
        const deliveriesSnapshot = await deliveriesQuery.get();
        
        const container = document.getElementById('all-deliveries');
        container.innerHTML = '';
        
        if (deliveriesSnapshot.empty) {
            container.innerHTML = '<p class="empty-state">Nenhuma entrega</p>';
            return;
        }
        
        deliveriesSnapshot.forEach(doc => {
            const deliveryData = doc.data();
            renderDeliveryCard(container, deliveryData, doc.id);
        });
    } catch (error) {
        console.error('Erro ao carregar entregas:', error);
    }
}

// Renderizar entregas pendentes
function renderPendingDeliveries(snapshot) {
    const container = document.getElementById('pending-deliveries');
    container.innerHTML = '';
    
    if (snapshot.empty) {
        container.innerHTML = '<p class="empty-state">Nenhuma entrega pendente</p>';
        return;
    }
    
    snapshot.forEach(doc => {
        const deliveryData = doc.data();
        renderDeliveryCard(container, deliveryData, doc.id);
    });
}

// Renderizar entregas concluídas
function renderCompletedDeliveries(snapshot) {
    const container = document.getElementById('completed-deliveries');
    container.innerHTML = '';
    
    if (snapshot.empty) {
        container.innerHTML = '<p class="empty-state">Nenhuma entrega concluída</p>';
        return;
    }
    
    snapshot.forEach(doc => {
        const deliveryData = doc.data();
        renderDeliveryCard(container, deliveryData, doc.id);
    });
}

// Função auxiliar para formatar datas do Firebase
function formatDate(timestamp) {
    if (!timestamp) return new Date().toLocaleDateString('pt-BR');
    
    // Se for Timestamp do Firebase
    if (timestamp.toDate && typeof timestamp.toDate === 'function') {
        return timestamp.toDate().toLocaleDateString('pt-BR');
    }
    
    // Se for Date object
    if (timestamp instanceof Date) {
        return timestamp.toLocaleDateString('pt-BR');
    }
    
    // Se for string ou número
    return new Date(timestamp).toLocaleDateString('pt-BR');
}

// Renderizar card de entrega
function renderDeliveryCard(container, data, docId) {
    const statusLabels = {
        pending: '⏳ Pendente',
        in_route: '🔄 Em Rota',
        at_client: '📍 No Cliente',
        delivered: '✅ Entregue',
        cancelled: '❌ Cancelado'
    };
    
    const card = document.createElement('div');
    card.className = 'delivery-card';
    card.onclick = () => showDeliveryDetail(docId, data);
    
    card.innerHTML = `
        <div class="delivery-header">
            <span class="delivery-client">${data.client || 'Cliente'}</span>
            <span class="delivery-status status-${data.status}">${statusLabels[data.status] || data.status}</span>
        </div>
        <div class="delivery-address">${data.addr || 'Endereço não informado'}</div>
        <div class="delivery-meta">
            <span>📅 ${formatDate(data.createdAt)}</span>
            ${data.priority ? `<span>⚡ ${data.priority}</span>` : ''}
        </div>
    `;
    
    container.appendChild(card);
}

// Iniciar rastreamento GPS
function startGPSTracking() {
    if ('geolocation' in navigator) {
        navigator.geolocation.watchPosition(
            (position) => {
                const lat = position.coords.latitude.toFixed(6);
                const lng = position.coords.longitude.toFixed(6);
                const speed = position.coords.speed ? (position.coords.speed * 3.6).toFixed(1) : '0';
                const accuracy = position.coords.accuracy.toFixed(0);
                
                document.getElementById('gps-lat').textContent = lat;
                document.getElementById('gps-lng').textContent = lng;
                document.getElementById('gps-speed').textContent = `${speed} km/h`;
                document.getElementById('gps-accuracy').textContent = `${accuracy} m`;
                
                // Atualizar localização no Firestore
                const uid = auth.currentUser?.uid;
                if (uid) {
                    db.collection('users').doc(uid).update({
                        location: {
                            latitude: position.coords.latitude,
                            longitude: position.coords.longitude,
                            timestamp: new Date()
                        },
                        onlineStatus: 'online',
                        lastSeen: new Date()
                    });
                }
            },
            (error) => {
                console.error('Erro ao obter localização:', error);
            },
            {
                enableHighAccuracy: true,
                timeout: 10000,
                maximumAge: 0
            }
        );
    }
}
