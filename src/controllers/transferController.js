
const express = require('express');
const router = express.Router();
const transferService = require('../services/transferService');


router.post('/', async (req, res) => {
    try {
        console.log('📥 Recebendo solicitação de transferência:', req.body);

        const { 
            contaOrigem, 
            contaDestino, 
            valor, 
            descricao,
            nomeRemetente,
            cpf,
            dataNascimento, 
            telefone 
        } = req.body;

      
        const camposObrigatorios = [
            { campo: contaOrigem, nome: 'contaOrigem' },
            { campo: contaDestino, nome: 'contaDestino' },
            { campo: valor, nome: 'valor' },
            { campo: descricao, nome: 'descricao' },
            { campo: nomeRemetente, nome: 'nomeRemetente' },
            { campo: cpf, nome: 'cpf' },
            { campo: dataNascimento, nome: 'dataNascimento' },
            { campo: telefone, nome: 'telefone' }
        ];

        const camposFaltantes = camposObrigatorios
            .filter(item => !item.campo)
            .map(item => item.nome);

        if (camposFaltantes.length > 0) {
            return res.status(400).json({
                success: false,
                error: `Dados incompletos. Campos obrigatórios: ${camposFaltantes.join(', ')}`
            });
        }

      
        const amount = parseFloat(valor);
        if (isNaN(amount) || amount <= 0) {
            return res.status(400).json({
                success: false,
                error: 'Valor deve ser um número maior que zero'
            });
        }

       
        const result = await transferService.executeTransfer({
            fromAccount: contaOrigem.toString(),
            toAccount: contaDestino.toString(),
            amount: amount,
            description: descricao,
            nomeRemetente: nomeRemetente,
            cpfRemetente: cpf,
            dataNascimentoRemetente: dataNascimento,
            telefoneRemetente: telefone
        });

        console.log('✅ Transferência realizada com sucesso:', result.transactionCode);

        res.status(200).json(result);

    } catch (error) {
        console.error('❌ Erro na transferência:', error.message);

        res.status(400).json({
            success: false,
            error: error.message,
            transactionCode: null
        });
    }
});


router.get('/', async (req, res) => {
    try {
        const transactions = await transferService.getAllTransactions();
        res.json({
            success: true,
            count: transactions.length,
            transactions: transactions
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});


router.get('/:codigo', async (req, res) => {
    try {
        const transactionRepository = require('../repositories/transactionRepository');
        const transaction = await transactionRepository.findByUniqueCode(req.params.codigo);
        
        if (!transaction) {
            return res.status(404).json({
                success: false,
                error: 'Transação não encontrada'
            });
        }

        res.json({
            success: true,
            transaction: transaction
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});


router.post('/contas/cadastro', async (req, res) => {
    try {
        const { 
            account_number, 
            user_name, 
            cpf, 
            data_nascimento, 
            telefone, 
            email,
            saldo_inicial = 0 
        } = req.body;

        console.log('📝 Recebendo solicitação de cadastro:', req.body);

        
        if (!account_number || !user_name || !cpf || !data_nascimento || !telefone) {
            return res.status(400).json({
                success: false,
                error: 'Número da conta, nome, CPF, data de nascimento e telefone são obrigatórios'
            });
        }

    
        const cpfValido = validarCPF(cpf);
        if (!cpfValido.valido) {
            return res.status(400).json({
                success: false,
                error: cpfValido.mensagem
            });
        }

       
        const accountRepo = require('../repositories/accountRepository');
        const contaExistente = await accountRepo.findByAccountNumber(account_number);
        const cpfExistente = await accountRepo.cpfExists(cpf);

        if (contaExistente) {
            return res.status(400).json({
                success: false,
                error: 'Número da conta já existe'
            });
        }

        if (cpfExistente) {
            return res.status(400).json({
                success: false,
                error: 'CPF já cadastrado'
            });
        }

        
        const [dia, mes, ano] = data_nascimento.split('/');
        const dataMySQL = `${ano}-${mes.padStart(2, '0')}-${dia.padStart(2, '0')}`;

       
        const accountId = await accountRepo.create({
            account_number,
            user_name, 
            balance: saldo_inicial,
            cpf,
            data_nascimento: dataMySQL,
            telefone,
            email: email || null
        });

        res.status(201).json({
            success: true,
            message: 'Conta cadastrada com sucesso!',
            data: {
                account_number,
                user_name,
                cpf,
                saldo_inicial
            }
        });

    } catch (error) {
        console.error('❌ Erro no cadastro:', error);
        res.status(500).json({
            success: false,
            error: error.message || 'Erro interno no cadastro'
        });
    }
});


function validarCPF(cpf) {
    cpf = cpf.replace(/\D/g, '');
    
    if (cpf.length !== 11) {
        return { valido: false, mensagem: 'CPF deve ter 11 dígitos' };
    }
    
   
    if (/^(\d)\1+$/.test(cpf)) {
        return { valido: false, mensagem: 'CPF inválido' };
    }
    
    
    let soma = 0;
    for (let i = 0; i < 9; i++) {
        soma += parseInt(cpf.charAt(i)) * (10 - i);
    }
    let resto = 11 - (soma % 11);
    let digito1 = resto >= 10 ? 0 : resto;
    
    if (digito1 !== parseInt(cpf.charAt(9))) {
        return { valido: false, mensagem: 'CPF inválido' };
    }
    
    soma = 0;
    for (let i = 0; i < 10; i++) {
        soma += parseInt(cpf.charAt(i)) * (11 - i);
    }
    resto = 11 - (soma % 11);
    let digito2 = resto >= 10 ? 0 : resto;
    
    if (digito2 !== parseInt(cpf.charAt(10))) {
        return { valido: false, mensagem: 'CPF inválido' };
    }
    
    return { valido: true, mensagem: '' };
}

module.exports = router;