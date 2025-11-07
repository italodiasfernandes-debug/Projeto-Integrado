
const { pool } = require('../config/database');

async function createTables() {
    try {
        console.log('🔄 Criando tabelas no banco de dados...');

       
        await pool.execute(`
            CREATE TABLE IF NOT EXISTS accounts (
                id VARCHAR(36) PRIMARY KEY DEFAULT (UUID()),
                account_number VARCHAR(20) UNIQUE NOT NULL,
                balance DECIMAL(15,2) DEFAULT 0.00,
                user_name VARCHAR(100) NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
            )
        `);

      
        await pool.execute(`
            CREATE TABLE IF NOT EXISTS transactions (
                id VARCHAR(36) PRIMARY KEY DEFAULT (UUID()),
                from_account VARCHAR(20) NOT NULL,
                to_account VARCHAR(20) NOT NULL,
                amount DECIMAL(15,2) NOT NULL,
                unique_code VARCHAR(50) UNIQUE NOT NULL,
                status ENUM('PENDING', 'COMPLETED', 'FAILED') DEFAULT 'PENDING',
                description VARCHAR(255),
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (from_account) REFERENCES accounts(account_number),
                FOREIGN KEY (to_account) REFERENCES accounts(account_number)
            )
        `);

        console.log('✅ Tabelas criadas com sucesso!');

       
        await seedInitialData();

    } catch (error) {
        console.error('❌ Erro ao criar tabelas:', error.message);
        throw error;
    }
}

async function seedInitialData() {
    try {
       
        await pool.execute(`
            INSERT IGNORE INTO accounts (account_number, balance, user_name) VALUES
            ('12345', 1000.00, 'João Silva'),
            ('67890', 500.00, 'Maria Santos'),
            ('11111', 2500.00, 'Pedro Oliveira')
        `);

        console.log('📊 Dados iniciais inseridos com sucesso!');
        console.log('💳 Contas disponíveis para teste:');
        console.log('   - 12345 (João Silva) - Saldo: R$ 1000.00');
        console.log('   - 67890 (Maria Santos) - Saldo: R$ 500.00');
        console.log('   - 11111 (Pedro Oliveira) - Saldo: R$ 2500.00');

    } catch (error) {
        console.log('ℹ️ Dados iniciais já existem ou erro ao inserir:', error.message);
    }
}

module.exports = { createTables };