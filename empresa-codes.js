// Sistema de Códigos de Vinculação de Empresa

// ==================== GERAÇÃO DE CÓDIGOS ====================
/**
 * Gera um código único de vinculação para empresa
 * @returns {string} Código de 6 caracteres alfanuméricos
 */
function generateCompanyCode() {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let code = '';
    
    for (let i = 0; i < 6; i++) {
        code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    
    return code;
}

/**
 * Gera um código único garantindo que não exista no Firestore
 * @param {Firestore} db - Instância do Firestore
 * @returns {Promise<string>} Código único
 */
async function generateUniqueCompanyCode(db) {
    let code;
    let isUnique = false;
    let attempts = 0;
    const maxAttempts = 10;
    
    while (!isUnique && attempts < maxAttempts) {
        code = generateCompanyCode();
        
        try {
            const snapshot = await db.collection('empresas')
                .where('codigoVinculacao', '==', code)
                .limit(1)
                .get();
            
            if (snapshot.empty) {
                isUnique = true;
            }
        } catch (error) {
            console.error('Erro ao verificar unicidade do código:', error);
        }
        
        attempts++;
    }
    
    if (!isUnique) {
        throw new Error('Não foi possível gerar um código único após várias tentativas');
    }
    
    return code;
}

// ==================== VALIDAÇÃO DE CÓDIGOS ====================
/**
 * Valida o formato de um código de empresa
 * @param {string} code - Código a validar
 * @returns {boolean} True se o formato for válido
 */
function validateCompanyCodeFormat(code) {
    if (!code || typeof code !== 'string') {
        return false;
    }
    
    // Deve ter exatamente 6 caracteres alfanuméricos
    const regex = /^[A-Z0-9]{6}$/;
    return regex.test(code.toUpperCase());
}

/**
 * Verifica se um código existe no Firestore
 * @param {Firestore} db - Instância do Firestore
 * @param {string} code - Código a verificar
 * @returns {Promise<Object|null>} Dados da empresa ou null se não existir
 */
async function getEmpresaByCode(db, code) {
    if (!validateCompanyCodeFormat(code)) {
        return null;
    }
    
    try {
        const snapshot = await db.collection('empresas')
            .where('codigoVinculacao', '==', code.toUpperCase())
            .limit(1)
            .get();
        
        if (!snapshot.empty) {
            const doc = snapshot.docs[0];
            return {
                id: doc.id,
                ...doc.data()
            };
        }
        
        return null;
    } catch (error) {
        console.error('Erro ao buscar empresa por código:', error);
        return null;
    }
}

// ==================== CRIAÇÃO DE EMPRESA ====================
/**
 * Cria uma nova empresa com código de vinculação
 * @param {Firestore} db - Instância do Firestore
 * @param {string} nomeEmpresa - Nome da empresa
 * @param {string} adminUid - UID do administrador
 * @returns {Promise<Object>} Dados da empresa criada
 */
async function createEmpresa(db, nomeEmpresa, adminUid) {
    try {
        const codigoVinculacao = await generateUniqueCompanyCode(db);
        
        const empresaData = {
            nomeEmpresa: nomeEmpresa,
            adminUid: adminUid,
            codigoVinculacao: codigoVinculacao,
            createdAt: new Date(),
            updatedAt: new Date()
        };
        
        const docRef = await db.collection('empresas').add(empresaData);
        
        return {
            id: docRef.id,
            ...empresaData
        };
    } catch (error) {
        console.error('Erro ao criar empresa:', error);
        throw error;
    }
}

// ==================== ATUALIZAÇÃO DE CÓDIGO ====================
/**
 * Regenera o código de vinculação de uma empresa
 * @param {Firestore} db - Instância do Firestore
 * @param {string} empresaId - ID da empresa
 * @returns {Promise<string>} Novo código gerado
 */
async function regenerateCompanyCode(db, empresaId) {
    try {
        const newCode = await generateUniqueCompanyCode(db);
        
        await db.collection('empresas').doc(empresaId).update({
            codigoVinculacao: newCode,
            updatedAt: new Date()
        });
        
        return newCode;
    } catch (error) {
        console.error('Erro ao regenerar código:', error);
        throw error;
    }
}

// ==================== VERIFICAÇÃO DE VINCULAÇÃO ====================
/**
 * Verifica se um motorista está vinculado a uma empresa
 * @param {Firestore} db - Instância do Firestore
 * @param {string} driverUid - UID do motorista
 * @param {string} empresaId - ID da empresa
 * @returns {Promise<boolean>} True se estiver vinculado
 */
async function isDriverLinkedToEmpresa(db, driverUid, empresaId) {
    try {
        const doc = await db.collection('users').doc(driverUid).get();
        
        if (doc.exists) {
            const userData = doc.data();
            return userData.empresaId === empresaId && userData.status === 'approved';
        }
        
        return false;
    } catch (error) {
        console.error('Erro ao verificar vinculação:', error);
        return false;
    }
}

/**
 * Obtém todos os motoristas vinculados a uma empresa
 * @param {Firestore} db - Instância do Firestore
 * @param {string} empresaId - ID da empresa
 * @returns {Promise<Array>} Lista de motoristas
 */
async function getEmpresaDrivers(db, empresaId) {
    try {
        const snapshot = await db.collection('users')
            .where('empresaId', '==', empresaId)
            .where('role', '==', 'driver')
            .where('status', '==', 'approved')
            .get();
        
        const drivers = [];
        snapshot.forEach(doc => {
            drivers.push({
                id: doc.id,
                ...doc.data()
            });
        });
        
        return drivers;
    } catch (error) {
        console.error('Erro ao obter motoristas da empresa:', error);
        return [];
    }
}

// ==================== ESTATÍSTICAS DA EMPRESA ====================
/**
 * Obtém estatísticas de uma empresa
 * @param {Firestore} db - Instância do Firestore
 * @param {string} empresaId - ID da empresa
 * @returns {Promise<Object>} Estatísticas da empresa
 */
async function getEmpresaStats(db, empresaId) {
    try {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        
        // Entregas de hoje
        const todayDeliveries = await db.collection('deliveries')
            .where('adminCode', '==', empresaId)
            .where('createdAt', '>=', today)
            .get();
        
        // Total de motoristas
        const drivers = await getEmpresaDrivers(db, empresaId);
        
        // Solicitações pendentes
        const pendingRequests = await db.collection('solicitacoes')
            .where('empresaId', '==', empresaId)
            .where('status', '==', 'pending')
            .get();
        
        let completed = 0;
        let inTransit = 0;
        let pending = 0;
        
        todayDeliveries.forEach(doc => {
            const status = doc.data().status;
            if (status === 'delivered') completed++;
            else if (status === 'in_route' || status === 'at_client') inTransit++;
            else if (status === 'pending') pending++;
        });
        
        return {
            totalDeliveriesToday: todayDeliveries.size,
            completedToday: completed,
            inTransitToday: inTransit,
            pendingToday: pending,
            totalDrivers: drivers.length,
            pendingRequests: pendingRequests.size
        };
    } catch (error) {
        console.error('Erro ao obter estatísticas:', error);
        return {
            totalDeliveriesToday: 0,
            completedToday: 0,
            inTransitToday: 0,
            pendingToday: 0,
            totalDrivers: 0,
            pendingRequests: 0
        };
    }
}

// ==================== EXPORTAÇÕES ====================
// Se estiver usando módulos, descomente as linhas abaixo:
// export {
//     generateCompanyCode,
//     generateUniqueCompanyCode,
//     validateCompanyCodeFormat,
//     getEmpresaByCode,
//     createEmpresa,
//     regenerateCompanyCode,
//     isDriverLinkedToEmpresa,
//     getEmpresaDrivers,
//     getEmpresaStats
// };
