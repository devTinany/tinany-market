const express = require('express');
const router = express.Router();
const conexao = require('../database/conexao');
const verificarToken = require('../middleware/auth');

// formatar data na hora local
function formatarDataLocal(date) {
  const ano = date.getFullYear();
  const mes = String(date.getMonth() + 1).padStart(2, '0');
  const dia = String(date.getDate()).padStart(2, '0');
  const horas = String(date.getHours()).padStart(2, '0');
  const minutos = String(date.getMinutes()).padStart(2, '0');
  const segundos = String(date.getSeconds()).padStart(2, '0');
  return `${ano}-${mes}-${dia} ${horas}:${minutos}:${segundos}`;
}

// inicio e fim de cada periodo
const getDateRange = (period) => {
  const now = new Date();
  let startDate = new Date();

  switch (period) {
    case 'Ontem':
      startDate.setDate(now.getDate() - 1);
      startDate.setHours(0, 0, 0, 0);
      now.setDate(now.getDate() - 1);
      now.setHours(23, 59, 59, 999);
      break;
    case 'Semana':
      const dayOfWeek = now.getDay() || 7;
      const daysToSubtract = dayOfWeek === 1 ? 0 : (dayOfWeek - 1);
      startDate.setDate(now.getDate() - daysToSubtract);
      startDate.setHours(0, 0, 0, 0);
      break;
    case 'Mês':
      startDate = new Date(now.getFullYear(), now.getMonth(), 1);
      startDate.setHours(0, 0, 0, 0);
      break;
    case 'Ano':
      startDate = new Date(now.getFullYear(), 0, 1);
      startDate.setHours(0, 0, 0, 0);
      break;
    case 'Hoje':
    default:
      startDate.setHours(0, 0, 0, 0);
      now.setHours(23, 59, 59, 999);
      break;
  }

  return {
    start: formatarDataLocal(startDate),
    end: formatarDataLocal(now)
  };
};

const HORARIOS_FIXOS = ['07:00', '10:00', '13:00', '15:00', '18:00', '21:00', '23:00'];
const DIAS_SEMANA_PT = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];
const MESES_PT = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
];

// numero da semana no ano
function getWeekNumber(d) {
  const date = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  date.setUTCDate(date.getUTCDate() + 4 - (date.getUTCDay() || 7));
  const yearStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1));
  return Math.ceil((((date - yearStart) / 86400000) + 1) / 7);
}

// sql do grafico para cada periodo
function queryBaseDadosVendas(period) {
  switch (period) {
    case 'Hoje':
    case 'Ontem':
      return `
        SELECT DATE_FORMAT(v.data_venda, '%H:00') as time_label,
               COUNT(DISTINCT v.id) as vendas,
               COALESCE(SUM(v.total), 0) as receita,
               ROUND(COALESCE(SUM(v.total), 0) * 0.30, 2) as lucro
        FROM vendas v
        WHERE v.status != 'cancelada' AND v.data_venda BETWEEN ? AND ?
        GROUP BY time_label
      `;

    case 'Semana':
      return `
        SELECT DATE_FORMAT(v.data_venda, '%Y-%m-%d') as time_label,
               COUNT(DISTINCT v.id) as vendas,
               COALESCE(SUM(v.total), 0) as receita,
               ROUND(COALESCE(SUM(v.total), 0) * 0.30, 2) as lucro
        FROM vendas v
        WHERE v.status != 'cancelada' AND v.data_venda BETWEEN ? AND ?
        GROUP BY time_label
        ORDER BY time_label ASC
      `;

    case 'Mês':
      return `
        SELECT WEEK(v.data_venda, 1) as semana_iso,
               COUNT(DISTINCT v.id) as vendas,
               COALESCE(SUM(v.total), 0) as receita,
               ROUND(COALESCE(SUM(v.total), 0) * 0.30, 2) as lucro
        FROM vendas v
        WHERE v.status != 'cancelada' AND v.data_venda BETWEEN ? AND ?
        GROUP BY semana_iso
        ORDER BY semana_iso ASC
      `;

    case 'Ano':
      return `
        SELECT MONTH(v.data_venda) as mes_numero,
               COUNT(DISTINCT v.id) as vendas,
               COALESCE(SUM(v.total), 0) as receita,
               ROUND(COALESCE(SUM(v.total), 0) * 0.30, 2) as lucro
        FROM vendas v
        WHERE v.status != 'cancelada' AND v.data_venda BETWEEN ? AND ?
        GROUP BY mes_numero
        ORDER BY mes_numero ASC
      `;

    default:
      return null;
  }
}

// preparar os dados para o grafico
function processarDadosGrafico(period, rows) {
  switch (period) {
    case 'Hoje':
    case 'Ontem': {
      const mapa = new Map(rows.map(r => [r.time_label, r]));
      return HORARIOS_FIXOS.map(hora => {
        const r = mapa.get(hora);
        return {
          time: hora,
          vendas: Number(r?.vendas) || 0,
          receita: Number(r?.receita) || 0,
          lucro: Number(r?.lucro) || 0,
        };
      });
    }

    case 'Semana': {
      const mapa = new Map(rows.map(r => [r.time_label, r]));
      const hoje = new Date();
      const diaSemana = hoje.getDay() || 7;
      const segunda = new Date(hoje);
      segunda.setDate(hoje.getDate() - (diaSemana - 1));
      segunda.setHours(0, 0, 0, 0);

      return DIAS_SEMANA_PT.map((dia, idx) => {
        const dataDia = new Date(segunda);
        dataDia.setDate(segunda.getDate() + idx);
        const label = `${dataDia.getFullYear()}-${String(dataDia.getMonth() + 1).padStart(2, '0')}-${String(dataDia.getDate()).padStart(2, '0')}`;
        const r = mapa.get(label);
        return {
          time: dia,
          vendas: Number(r?.vendas) || 0,
          receita: Number(r?.receita) || 0,
          lucro: Number(r?.lucro) || 0,
        };
      });
    }

    case 'Mês': {
      // mostrar todas as semanas do mes, mesmo sem vendas
      const mapa = new Map(rows.map(r => [r.semana_iso, r]));
      const hoje = new Date();
      const primeiroDia = new Date(hoje.getFullYear(), hoje.getMonth(), 1);
      const ultimoDia = new Date(hoje.getFullYear(), hoje.getMonth() + 1, 0);

      const primeiraSemana = getWeekNumber(primeiroDia);
      const ultimaSemana = getWeekNumber(ultimoDia);
      const totalSemanas = ultimaSemana - primeiraSemana + 1;

      return Array.from({ length: totalSemanas }, (_, idx) => {
        const semanaIso = primeiraSemana + idx;
        const r = mapa.get(semanaIso);
        return {
          time: `Semana ${idx + 1}`,
          vendas: Number(r?.vendas) || 0,
          receita: Number(r?.receita) || 0,
          lucro: Number(r?.lucro) || 0,
        };
      });
    }

    case 'Ano': {
      const mapa = new Map(rows.map(r => [r.mes_numero, r]));
      return MESES_PT.map((mes, idx) => {
        const r = mapa.get(idx + 1);
        return {
          time: mes,
          vendas: Number(r?.vendas) || 0,
          receita: Number(r?.receita) || 0,
          lucro: Number(r?.lucro) || 0,
        };
      });
    }

    default:
      return [];
  }
}

router.get('/stats', verificarToken, async (req, res) => {
  try {
    const period = req.query.period || 'Hoje';
    const { start, end } = getDateRange(period);

    // dados do grafico
    const sqlGrafico = queryBaseDadosVendas(period);
    if (!sqlGrafico) {
      return res.status(400).json({ success: false, message: 'Período inválido' });
    }

    const [rowsGrafico] = await conexao.query(sqlGrafico, [start, end]);
    const chart_data = processarDadosGrafico(period, rowsGrafico);

    // totais do periodo
    const [salesResult] = await conexao.query(
      `SELECT COUNT(id) as total_orders, SUM(total) as total_revenue 
       FROM vendas WHERE status != 'cancelada' AND data_venda BETWEEN ? AND ?`,
      [start, end]
    );

    const [customersResult] = await conexao.query(
      `SELECT COUNT(id) as new_customers 
       FROM clientes WHERE criado_em BETWEEN ? AND ?`,
      [start, end]
    );

    // receita por metodo de pagamento
    const [paymentResult] = await conexao.query(
      `SELECT forma_pagamento, SUM(total) as total 
       FROM vendas WHERE status != 'cancelada' AND data_venda BETWEEN ? AND ? 
       GROUP BY forma_pagamento`,
      [start, end]
    );

    const colors = ['#1a3c3a', '#b78d30', '#2a9d8f', '#dc2626', '#8b5cf6'];
    const revenue_pie = paymentResult.map((row, index) => ({
      name: row.forma_pagamento || 'Outros',
      value: Number(row.total) || 0,
      color: colors[index % colors.length]
    }));

    res.json({
      success: true,
      data: {
        total_revenue: Number(salesResult[0].total_revenue) || 0,
        total_orders: Number(salesResult[0].total_orders) || 0,
        new_customers: Number(customersResult[0].new_customers) || 0,
        chart_data,
        revenue_pie,
      }
    });
  } catch (error) {
    console.error('Erro na rota /stats:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// melhores funcionarios
router.get('/employees', verificarToken, async (req, res) => {
  try {
    const period = req.query.period || 'Hoje';
    const { start, end } = getDateRange(period);

    const [results] = await conexao.query(
      `SELECT u.nome, u.tipo, COUNT(v.id) as num_vendas, SUM(v.total) as total_vendas 
       FROM usuarios u LEFT JOIN vendas v ON u.id = v.usuario_id 
       WHERE v.status != 'cancelada' AND v.data_venda BETWEEN ? AND ? 
       GROUP BY u.id ORDER BY total_vendas DESC LIMIT 5`,
      [start, end]
    );

    const employees = results.map(emp => ({
      name: emp.nome,
      role: emp.tipo === 'admin' ? 'Administrador' : 'Funcionário',
      sales: Number(emp.total_vendas) || 0,
      avatar: emp.nome.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase()
    }));

    res.json({ success: true, data: employees });
  } catch (error) {
    console.error('Erro na rota /employees:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// produtos mais vendidos
router.get('/trending-products', verificarToken, async (req, res) => {
  try {
    const period = req.query.period || 'Hoje';
    const { start, end } = getDateRange(period);

    const [results] = await conexao.query(
      `SELECT p.nome, p.imagem, c.nome as categoria, SUM(iv.quantidade) as total_vendido, SUM(iv.subtotal) as receita 
       FROM produtos p LEFT JOIN categorias c ON p.categoria_id = c.id INNER JOIN itens_venda iv ON p.id = iv.produto_id 
       INNER JOIN vendas v ON iv.venda_id = v.id 
       WHERE v.status != 'cancelada' AND v.data_venda BETWEEN ? AND ? 
       GROUP BY p.id ORDER BY total_vendido DESC LIMIT 6`,
      [start, end]
    );

    const dishes = results.map(dish => ({
      name: dish.nome,
      category: dish.categoria || 'Geral',
      orders: Number(dish.total_vendido) || 0,
      receita: Number(dish.receita) || 0,
      image: dish.imagem
    }));

    res.json({ success: true, data: dishes });
  } catch (error) {
    console.error('Erro na rota /trending-products:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;