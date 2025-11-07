
const { pool } = require('../config/database');

class AccountRepository {
    
    
    async findByAccountNumber(accountNumber) {
        try {
            console.log(`🔍 Buscando conta: ${accountNumber}`);
            
            const [rows] = await pool.execute(
                'SELECT * FROM accounts WHERE account_number = ?',
                [accountNumber]
            );

            if (rows.length > 0) {
                console.log(`✅ Conta encontrada: ${accountNumber}`);
                return rows[0];
            } else {
                console.log(`❌ Conta não encontrada: ${accountNumber}`);
                return null;
            }
        } catch (error) {
            console.error('❌ Erro ao buscar conta:', error.message);
            throw new Error(`Erro ao buscar conta: ${error.message}`);
        }
    }

  
    async findByCPF(cpf) {
        try {
            console.log(`🔍 Buscando conta por CPF: ${cpf}`);
            
            const [rows] = await pool.execute(
                'SELECT * FROM accounts WHERE cpf = ?',
                [cpf]
            );

            if (rows.length > 0) {
                console.log(`✅ Conta encontrada para CPF: ${cpf}`);
                return rows[0];
            } else {
                console.log(`❌ Nenhuma conta encontrada para CPF: ${cpf}`);
                return null;
            }
        } catch (error) {
            console.error('❌ Erro ao buscar conta por CPF:', error.message);
            throw new Error(`Erro ao buscar conta por CPF: ${error.message}`);
        }
    }

   
    async hasSufficientBalance(accountNumber, amount) {
        try {
            console.log(`💰 Verificando saldo da conta ${accountNumber} para valor: ${amount}`);
            
            const account = await this.findByAccountNumber(accountNumber);
            if (!account) {
                throw new Error('Conta não encontrada');
            }

            const saldoSuficiente = parseFloat(account.balance) >= parseFloat(amount);
            console.log(`✅ Saldo verificado: ${saldoSuficiente ? 'SUFICIENTE' : 'INSUFICIENTE'}`);
            
            return saldoSuficiente;
        } catch (error) {
            console.error('❌ Erro ao verificar saldo:', error.message);
            throw new Error(`Erro ao verificar saldo: ${error.message}`);
        }
    }

    
    async updateBalance(accountNumber, newBalance) {
        try {
            console.log(`🔄 Atualizando saldo da conta ${accountNumber} para: ${newBalance}`);
            
            const [result] = await pool.execute(
                'UPDATE accounts SET balance = ? WHERE account_number = ?',
                [newBalance, accountNumber]
            );

            const sucesso = result.affectedRows > 0;
            console.log(`✅ Saldo atualizado: ${sucesso ? 'SIM' : 'NÃO'}`);
            
            return sucesso;
        } catch (error) {
            console.error('❌ Erro ao atualizar saldo:', error.message);
            throw new Error(`Erro ao atualizar saldo: ${error.message}`);
        }
    }

    
    async transferFunds(fromAccount, toAccount, amount) {
        const connection = await pool.getConnection();
        
        try {
            console.log(`🔄 Iniciando transferência atômica: ${fromAccount} → ${toAccount} (R$ ${amount})`);
            await connection.beginTransaction();

            
            const [fromAccountData] = await connection.execute(
                'SELECT balance FROM accounts WHERE account_number = ? FOR UPDATE',
                [fromAccount]
            );

            if (!fromAccountData[0]) {
                throw new Error('Conta origem não encontrada');
            }

            const newFromBalance = parseFloat(fromAccountData[0].balance) - parseFloat(amount);
            
            if (newFromBalance < 0) {
                throw new Error('Saldo insuficiente');
            }

            await connection.execute(
                'UPDATE accounts SET balance = ? WHERE account_number = ?',
                [newFromBalance, fromAccount]
            );

            console.log(`✅ Débito realizado: ${fromAccount} → Novo saldo: R$ ${newFromBalance}`);

            
            const [toAccountData] = await connection.execute(
                'SELECT balance FROM accounts WHERE account_number = ? FOR UPDATE',
                [toAccount]
            );

            if (!toAccountData[0]) {
                throw new Error('Conta destino não encontrada');
            }

            const newToBalance = parseFloat(toAccountData[0].balance) + parseFloat(amount);
            
            await connection.execute(
                'UPDATE accounts SET balance = ? WHERE account_number = ?',
                [newToBalance, toAccount]
            );

            console.log(`✅ Crédito realizado: ${toAccount} → Novo saldo: R$ ${newToBalance}`);

            await connection.commit();
            console.log('✅ Transação commitada com sucesso');
            return true;

        } catch (error) {
            await connection.rollback();
            console.error('❌ Erro na transferência - Rollback realizado:', error.message);
            throw error;
        } finally {
            connection.release();
        }
    }

    
    async create(accountData) {
        try {
            const { 
                account_number, 
                user_name, 
                balance = 0, 
                cpf, 
                data_nascimento, 
                telefone, 
                email 
            } = accountData;

            console.log(`📝 Criando nova conta: ${account_number} para ${user_name}`);

            const [result] = await pool.execute(
                `INSERT INTO accounts 
                 (account_number, user_name, balance, cpf, data_nascimento, telefone, email) 
                 VALUES (?, ?, ?, ?, ?, ?, ?)`,
                [account_number, user_name, balance, cpf, data_nascimento, telefone, email]
            );

            console.log(`✅ Conta criada com ID: ${result.insertId}`);
            return result.insertId;

        } catch (error) {
            console.error('❌ Erro ao criar conta:', error.message);
            
            if (error.code === 'ER_DUP_ENTRY') {
                if (error.message.includes('account_number')) {
                    throw new Error('Número da conta já existe');
                } else if (error.message.includes('cpf')) {
                    throw new Error('CPF já cadastrado');
                }
            }
            
            throw new Error(`Erro ao criar conta: ${error.message}`);
        }
    }

   
    async findAll() {
        try {
            console.log('📋 Buscando todas as contas...');
            
            const [rows] = await pool.execute(
                'SELECT * FROM accounts ORDER BY created_at DESC'
            );

            console.log(`✅ Encontradas ${rows.length} contas`);
            return rows;

        } catch (error) {
            console.error('❌ Erro ao buscar contas:', error.message);
            throw new Error(`Erro ao buscar contas: ${error.message}`);
        }
    }

    
    async updateDadosPessoais(accountNumber, dadosPessoais) {
        try {
            const { cpf, data_nascimento, telefone, email } = dadosPessoais;
            
            console.log(`🔄 Atualizando dados pessoais da conta: ${accountNumber}`);

            const [result] = await pool.execute(
                'UPDATE accounts SET cpf = ?, data_nascimento = ?, telefone = ?, email = ? WHERE account_number = ?',
                [cpf, data_nascimento, telefone, email, accountNumber]
            );

            const sucesso = result.affectedRows > 0;
            console.log(`✅ Dados pessoais atualizados: ${sucesso ? 'SIM' : 'NÃO'}`);
            
            return sucesso;
        } catch (error) {
            console.error('❌ Erro ao atualizar dados pessoais:', error.message);
            throw new Error(`Erro ao atualizar dados pessoais: ${error.message}`);
        }
    }

    
    async cpfExists(cpf, excludeAccountNumber = null) {
        try {
            let query = 'SELECT COUNT(*) as count FROM accounts WHERE cpf = ?';
            const params = [cpf];
            
            if (excludeAccountNumber) {
                query += ' AND account_number != ?';
                params.push(excludeAccountNumber);
            }
            
            const [rows] = await pool.execute(query, params);
            const existe = rows[0].count > 0;
            
            console.log(`🔍 CPF ${cpf} existe: ${existe}`);
            return existe;

        } catch (error) {
            console.error('❌ Erro ao verificar CPF:', error.message);
            throw new Error(`Erro ao verificar CPF: ${error.message}`);
        }
    }

    
    async accountNumberExists(accountNumber) {
        try {
            const [rows] = await pool.execute(
                'SELECT COUNT(*) as count FROM accounts WHERE account_number = ?',
                [accountNumber]
            );
            
            const existe = rows[0].count > 0;
            console.log(`🔍 Conta ${accountNumber} existe: ${existe}`);
            
            return existe;
        } catch (error) {
            console.error('❌ Erro ao verificar número da conta:', error.message);
            throw new Error(`Erro ao verificar número da conta: ${error.message}`);
        }
    }

    
    async findByUserName(name) {
        try {
            console.log(`🔍 Buscando contas por nome: ${name}`);
            
            const [rows] = await pool.execute(
                'SELECT * FROM accounts WHERE user_name LIKE ? ORDER BY user_name',
                [`%${name}%`]
            );

            console.log(`✅ Encontradas ${rows.length} contas para "${name}"`);
            return rows;

        } catch (error) {
            console.error('❌ Erro ao buscar contas por nome:', error.message);
            throw new Error(`Erro ao buscar contas por nome: ${error.message}`);
        }
    }

   
    async getEstatisticas() {
        try {
            console.log('📊 Calculando estatísticas das contas...');
            
            
            const [totalResult] = await pool.execute(
                'SELECT COUNT(*) as total FROM accounts'
            );

            
            const [saldoResult] = await pool.execute(
                'SELECT SUM(balance) as saldo_total FROM accounts'
            );

           
            const [mediaResult] = await pool.execute(
                'SELECT AVG(balance) as media_saldo FROM accounts'
            );

           
            const [maiorSaldoResult] = await pool.execute(
                'SELECT user_name, balance FROM accounts ORDER BY balance DESC LIMIT 1'
            );

            const estatisticas = {
                totalContas: totalResult[0].total,
                saldoTotal: parseFloat(saldoResult[0].saldo_total || 0).toFixed(2),
                mediaSaldo: parseFloat(mediaResult[0].media_saldo || 0).toFixed(2),
                maiorSaldo: maiorSaldoResult[0] || null
            };

            console.log('✅ Estatísticas calculadas com sucesso');
            return estatisticas;

        } catch (error) {
            console.error('❌ Erro ao calcular estatísticas:', error.message);
            throw new Error(`Erro ao calcular estatísticas: ${error.message}`);
        }
    }

    
    async delete(accountNumber) {
        try {
            console.log(`🗑️  Deletando conta: ${accountNumber}`);
            
            const [result] = await pool.execute(
                'DELETE FROM accounts WHERE account_number = ?',
                [accountNumber]
            );

            const sucesso = result.affectedRows > 0;
            console.log(`✅ Conta deletada: ${sucesso ? 'SIM' : 'NÃO'}`);
            
            return sucesso;
        } catch (error) {
            console.error('❌ Erro ao deletar conta:', error.message);
            throw new Error(`Erro ao deletar conta: ${error.message}`);
        }
    }
}

module.exports = new AccountRepository();