
const { pool } = require('../config/database');

class TransactionRepository {
    
    async create(transactionData) {
        try {
            const { 
                from_account, 
                to_account, 
                amount, 
                unique_code, 
                description,
                nome_remetente,
                cpf_remetente,
                data_nascimento_remetente,
                telefone_remetente
            } = transactionData;

            console.log('📝 Registrando nova transação:', { from_account, to_account, amount, unique_code });

            // Inserir a transação
            const [result] = await pool.execute(
                `INSERT INTO transactions 
                 (from_account, to_account, amount, unique_code, status, description,
                  nome_remetente, cpf_remetente, data_nascimento_remetente, telefone_remetente) 
                 VALUES (?, ?, ?, ?, 'PENDING', ?, ?, ?, ?, ?)`,
                [
                    from_account, 
                    to_account, 
                    amount, 
                    unique_code, 
                    description,
                    nome_remetente,
                    cpf_remetente,
                    data_nascimento_remetente,
                    telefone_remetente
                ]
            );

            console.log('✅ Transação inserida com insertId:', result.insertId);

            // ✅ CORREÇÃO: Buscar pelo unique_code que acabamos de criar
            const [rows] = await pool.execute(
                'SELECT id FROM transactions WHERE unique_code = ?',
                [unique_code]
            );

            if (rows.length === 0) {
                throw new Error('Não foi possível recuperar o ID da transação criada');
            }

            console.log('✅ ID da transação recuperado:', rows[0].id);
            return rows[0].id; // ✅ Retorna o UUID correto

        } catch (error) {
            console.error('❌ Erro ao criar transação:', error.message);
            throw new Error(`Erro ao criar transação: ${error.message}`);
        }
    }

    async updateStatus(transactionId, status) {
        try {
            console.log(`🔄 Atualizando status da transação ${transactionId} para: ${status}`);
            
            // ✅ CORREÇÃO: Usar transactionId diretamente (já é o UUID)
            const [result] = await pool.execute(
                'UPDATE transactions SET status = ? WHERE id = ?',
                [status, transactionId]
            );

            if (result.affectedRows === 0) {
                console.warn(`⚠️ Nenhuma transação encontrada com ID: ${transactionId}`);
                return false;
            }

            console.log(`✅ Status atualizado. Linhas afetadas: ${result.affectedRows}`);
            return true;

        } catch (error) {
            console.error('❌ Erro ao atualizar status:', error.message);
            throw new Error(`Erro ao atualizar status: ${error.message}`);
        }
    }

    async findByUniqueCode(uniqueCode) {
        try {
            const [rows] = await pool.execute(
                'SELECT * FROM transactions WHERE unique_code = ?',
                [uniqueCode]
            );
            return rows.length > 0 ? rows[0] : null;
        } catch (error) {
            console.error('❌ Erro ao buscar transação:', error.message);
            throw error;
        }
    }

    async findAll() {
        try {
            const [rows] = await pool.execute(
                'SELECT * FROM transactions ORDER BY created_at DESC'
            );
            return rows;
        } catch (error) {
            console.error('❌ Erro ao buscar transações:', error.message);
            throw error;
        }
    }

    async findByAccount(accountNumber, limit = 10) {
        try {
            const [rows] = await pool.execute(
                `SELECT * FROM transactions 
                 WHERE from_account = ? OR to_account = ?
                 ORDER BY created_at DESC 
                 LIMIT ?`,
                [accountNumber, accountNumber, parseInt(limit)]
            );
            return rows;
        } catch (error) {
            console.error('❌ Erro ao buscar transações:', error.message);
            throw error;
        }
    }
}

module.exports = new TransactionRepository();