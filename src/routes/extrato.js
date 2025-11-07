
const express = require('express');
const router = express.Router();
const { pool } = require('../config/database');


router.post('/', async (req, res) => {
    try {
        const { idConta, cpf } = req.body;

        if (!idConta || !cpf) {
            return res.status(400).json({
                success: false,
                error: 'ID da conta e CPF são obrigatórios'
            });
        }

        
        const [contas] = await pool.execute(
            'SELECT account_number, user_name, cpf, balance FROM accounts WHERE id = ? AND cpf = ?',
            [idConta, cpf]
        );

        if (contas.length === 0) {
            return res.status(404).json({
                success: false,
                error: 'Conta não encontrada ou CPF incorreto'
            });
        }

        const conta = contas[0];

        
        const [transacoes] = await pool.execute(
            `SELECT id, from_account, to_account, amount, status, description, created_at
             FROM transactions
             WHERE from_account = ? OR to_account = ?
             ORDER BY created_at DESC`,
            [conta.account_number, conta.account_number]
        );

        res.json({
            success: true,
            conta: conta,
            transacoes: transacoes
        });

    } catch (error) {
        console.error('❌ Erro ao buscar extrato:', error.message);
        res.status(500).json({
            success: false,
            error: 'Erro interno ao buscar extrato'
        });
    }
});

module.exports = router;
