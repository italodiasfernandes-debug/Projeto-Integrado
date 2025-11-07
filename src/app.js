
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { testConnection } = require('./config/database');
const { createTables } = require('./database/init');
const transferRoutes = require('./controllers/transferController');
const extratoRoutes = require('./routes/extrato'); // ✅ Agora vai funcionar

const app = express();
const PORT = process.env.PORT || 3000;



app.use(cors());
app.use(express.json());

app.use(express.static('src/public'));


async function initializeApp() {
    console.log('🔄 Inicializando aplicação...');
    
    
    const dbConnected = await testConnection();
    
    if (!dbConnected) {
        console.log('❌ Não foi possível conectar ao banco de dados');
        process.exit(1);
    }

  
    await createTables();

    
    setupRoutes();

    app.listen(PORT, () => {
        console.log('═══════════════════════════════════════');
        console.log('🚀  API DE TRANSFERÊNCIAS INICIADA!');
        console.log(`📊  URL: http://localhost:${PORT}`);
        console.log('🗄️  Banco: ✅ CONECTADO E CONFIGURADO');
        console.log('⏰  Hora: ' + new Date().toLocaleString());
        console.log('═══════════════════════════════════════');
        console.log('💳 Endpoints disponíveis:');
        console.log('   GET  /');
        console.log('   GET  /health');
        console.log('   GET  /accounts');
        console.log('   POST /api/transferencias');
        console.log('   GET  /api/transferencias');
        console.log('   GET  /api/extrato/:conta');
        console.log('   POST /api/transferencias/contas/cadastro');
        console.log('═══════════════════════════════════════');
        console.log('📱 Páginas Web:');
        console.log('   📊 /              - Transferências');
        console.log('   📝 /cadastro.html  - Cadastro de Contas');
        console.log('   📱 /extrato.html   - Extrato Mobile');
        console.log('═══════════════════════════════════════');
    });
}

function setupRoutes() {
    
    app.get('/', (req, res) => {
        res.json({ 
            success: true,
            message: '🚀 API de Transferências Financeiras - ONLINE!',
            timestamp: new Date().toISOString(),
            endpoints: {
                health: '/health',
                accounts: '/accounts',
                transfer: {
                    list: 'GET /api/transferencias',
                    create: 'POST /api/transferencias',
                    cadastro: 'POST /api/transferencias/contas/cadastro'
                },
                extrato: 'GET /api/extrato/:conta'
            },
            pages: {
                main: '/',
                cadastro: '/cadastro.html',
                extrato: '/extrato.html'
            }
        });
    });

    
    app.get('/health', (req, res) => {
        res.json({ 
            status: 'OK',
            service: 'Transfer API', 
            version: '1.0.0',
            database: 'connected',
            timestamp: new Date().toISOString(),
            uptime: process.uptime()
        });
    });

    
    app.get('/accounts', async (req, res) => {
        try {
            const { pool } = require('./config/database');
            const [accounts] = await pool.execute('SELECT * FROM accounts');
            res.json(accounts);
        } catch (error) {
            res.status(500).json({ 
                success: false,
                error: error.message 
            });
        }
    });

    
    app.use('/api/transferencias', transferRoutes);
    
    
    app.use('/api/extrato', extratoRoutes);

    
    app.get('/cadastro.html', (req, res) => {
        res.sendFile(__dirname + '/public/cadastro.html');
    });

    
    app.get('/extrato.html', (req, res) => {
        res.sendFile(__dirname + '/public/extrato.html');
    });

    
    app.use('*', (req, res) => {
        res.status(404).json({
            success: false,
            error: 'Endpoint não encontrado',
            available_endpoints: {
                api: {
                    health: '/health',
                    accounts: '/accounts',
                    transfer: '/api/transferencias',
                    extrato: '/api/extrato/:conta'
                },
                pages: {
                    main: '/',
                    cadastro: '/cadastro.html',
                    extrato: '/extrato.html'
                }
            }
        });
    });
}


initializeApp().catch(error => {
    console.error('❌ Erro fatal na inicialização:', error);
    process.exit(1);
});