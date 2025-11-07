
const accountRepository = require('../repositories/accountRepository');
const transactionRepository = require('../repositories/transactionRepository');
const { v4: uuidv4 } = require('uuid');

class TransferService {
    
    async executeTransfer(transferData) {
        const { 
            fromAccount, 
            toAccount, 
            amount, 
            description,
            nomeRemetente,
            cpfRemetente,
            dataNascimentoRemetente,
            telefoneRemetente 
        } = transferData;

        console.log('🔄 Iniciando transferência com dados:', {
            fromAccount, 
            toAccount, 
            amount,
            nomeRemetente,
            cpfRemetente,
            dataNascimentoRemetente,
            telefoneRemetente
        });

        
        if (fromAccount === toAccount) {
            throw new Error('Não é possível transferir para a mesma conta');
        }

        if (amount <= 0) {
            throw new Error('Valor deve ser maior que zero');
        }

        
        if (!nomeRemetente || !cpfRemetente || !dataNascimentoRemetente || !telefoneRemetente) {
            throw new Error('Todos os dados do remetente são obrigatórios');
        }

        
        const uniqueCode = `TRF-${uuidv4().substring(0, 8).toUpperCase()}`;

        
        const transactionId = await transactionRepository.create({
            from_account: fromAccount,
            to_account: toAccount,
            amount: amount,
            unique_code: uniqueCode,
            description: description,
            nome_remetente: nomeRemetente,
            cpf_remetente: cpfRemetente,
            data_nascimento_remetente: this.formatarDataParaMySQL(dataNascimentoRemetente),
            telefone_remetente: telefoneRemetente
        });

        console.log('📝 Transação registrada com ID:', transactionId);

        try {
            
            const fromAccountExists = await accountRepository.findByAccountNumber(fromAccount);
            const toAccountExists = await accountRepository.findByAccountNumber(toAccount);

            if (!fromAccountExists) {
                throw new Error('Conta origem não encontrada');
            }

            if (!toAccountExists) {
                throw new Error('Conta destino não encontrada');
            }

            console.log('✅ Contas validadas com sucesso');

            
            const hasBalance = await accountRepository.hasSufficientBalance(fromAccount, amount);
            if (!hasBalance) {
                throw new Error('Saldo insuficiente para a transferência');
            }

            console.log('✅ Saldo validado com sucesso');

            
            await accountRepository.transferFunds(fromAccount, toAccount, amount);

            console.log('✅ Transferência de fundos realizada');

            
            await transactionRepository.updateStatus(transactionId, 'COMPLETED');

            console.log('✅ Status da transação atualizado para COMPLETED');

            
            const updatedFromAccount = await accountRepository.findByAccountNumber(fromAccount);
            const updatedToAccount = await accountRepository.findByAccountNumber(toAccount);

            console.log('✅ Dados atualizados obtidos');

            return {
                success: true,
                transactionCode: uniqueCode,
                message: 'Transferência realizada com sucesso!',
                data: {
                    remetente: {
                        nome: nomeRemetente,
                        cpf: cpfRemetente,
                        dataNascimento: dataNascimentoRemetente,
                        telefone: telefoneRemetente
                    },
                    fromAccount: {
                        number: fromAccount,
                        newBalance: parseFloat(updatedFromAccount.balance).toFixed(2)
                    },
                    toAccount: {
                        number: toAccount, 
                        newBalance: parseFloat(updatedToAccount.balance).toFixed(2)
                    },
                    amount: amount,
                    description: description,
                    timestamp: new Date().toISOString()
                }
            };

        } catch (error) {
            console.error('❌ Erro durante a transferência:', error.message);
            
            
            try {
                await transactionRepository.updateStatus(transactionId, 'FAILED');
                console.log('✅ Status da transação atualizado para FAILED');
            } catch (updateError) {
                console.error('❌ Erro ao atualizar status para FAILED:', updateError.message);
            }
            
            throw error;
        }
    }

    
    formatarDataParaMySQL(dataString) {
        if (!dataString) return null;
        
        try {
            
            const [dia, mes, ano] = dataString.split('/');
            
            
            if (!dia || !mes || !ano) {
                throw new Error('Formato de data inválido');
            }
            
            
            const dataObj = new Date(ano, mes - 1, dia);
            
            
            if (isNaN(dataObj.getTime())) {
                throw new Error('Data inválida');
            }
            
            return `${ano}-${mes.padStart(2, '0')}-${dia.padStart(2, '0')}`;
        } catch (error) {
            console.error('❌ Erro ao formatar data:', error.message);
            throw new Error('Formato de data inválido. Use DD/MM/AAAA');
        }
    }

    
    async getAllTransactions() {
        try {
            const transactions = await transactionRepository.findAll();
            console.log(`📋 Retornando ${transactions.length} transações`);
            return transactions;
        } catch (error) {
            console.error('❌ Erro ao buscar transações:', error.message);
            throw error;
        }
    }

    
    async getTransactionByCode(uniqueCode) {
        try {
            const transaction = await transactionRepository.findByUniqueCode(uniqueCode);
            if (transaction) {
                console.log(`✅ Transação encontrada: ${uniqueCode}`);
            } else {
                console.log(`❌ Transação não encontrada: ${uniqueCode}`);
            }
            return transaction;
        } catch (error) {
            console.error('❌ Erro ao buscar transação:', error.message);
            throw error;
        }
    }

    
    async getEstatisticas() {
        try {
            const { pool } = require('../config/database');
            
            
            const [totalResult] = await pool.execute(
                'SELECT COUNT(*) as total FROM transactions'
            );
            
            
            const [completadasResult] = await pool.execute(
                'SELECT COUNT(*) as completadas FROM transactions WHERE status = "COMPLETED"'
            );
            
            
            const [valorTotalResult] = await pool.execute(
                'SELECT SUM(amount) as valor_total FROM transactions WHERE status = "COMPLETED"'
            );
            
            return {
                totalTransacoes: totalResult[0].total,
                transacoesCompletadas: completadasResult[0].completadas,
                valorTotalTransferido: parseFloat(valorTotalResult[0].valor_total || 0).toFixed(2)
            };
        } catch (error) {
            console.error('❌ Erro ao obter estatísticas:', error.message);
            throw error;
        }
    }
}

module.exports = new TransferService();