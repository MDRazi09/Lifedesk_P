/**
 * LifeDesk - Interactive Chart.js Visualizations
 * Provides clean, responsive charts for Dashboard and Reports views
 */
import { Chart, registerables } from 'chart.js';
import { formatCurrency } from '../utils/formatters.js';

// Register all built-in Chart.js components
Chart.register(...registerables);

let expenseCatChartInstance = null;
let monthlyTrendChartInstance = null;
let assetCatChartInstance = null;

const CHART_COLORS = [
  '#4f46e5', '#0ea5e9', '#10b981', '#f59e0b', '#ec4899', 
  '#8b5cf6', '#14b8a6', '#f97316', '#64748b', '#06b6d4'
];

/**
 * Render Doughnut chart showing spending distribution by category
 */
export function renderExpenseCategoryChart(canvasId, expenses) {
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;

  if (expenseCatChartInstance) {
    expenseCatChartInstance.destroy();
    expenseCatChartInstance = null;
  }

  // Filter only 'Expense' types
  const expenseItems = (expenses || []).filter(e => e.type !== 'Income');

  if (expenseItems.length === 0) {
    showChartEmptyState(canvas, 'No expense records yet to visualize.');
    return;
  }
  clearChartEmptyState(canvas);

  // Group amounts by category
  const categoryTotals = {};
  expenseItems.forEach(item => {
    const cat = item.category || 'Other';
    const amt = Number(item.amount) || 0;
    categoryTotals[cat] = (categoryTotals[cat] || 0) + amt;
  });

  const labels = Object.keys(categoryTotals);
  const data = Object.values(categoryTotals);

  expenseCatChartInstance = new Chart(canvas, {
    type: 'doughnut',
    data: {
      labels,
      datasets: [{
        data,
        backgroundColor: CHART_COLORS.slice(0, labels.length),
        borderWidth: 2,
        borderColor: '#ffffff',
        hoverOffset: 6
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: 'bottom',
          labels: { boxWidth: 12, padding: 14, font: { family: 'Inter', size: 12 } }
        },
        tooltip: {
          callbacks: {
            label: function(context) {
              const label = context.label || '';
              const value = context.parsed || 0;
              const total = context.dataset.data.reduce((a, b) => a + b, 0);
              const pct = total > 0 ? ((value / total) * 100).toFixed(1) : 0;
              return ` ${label}: ${formatCurrency(value)} (${pct}%)`;
            }
          }
        }
      },
      cutout: '65%'
    }
  });
}

/**
 * Render Bar chart comparing Monthly Spending vs Income
 */
export function renderMonthlyTrendChart(canvasId, expenses) {
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;

  if (monthlyTrendChartInstance) {
    monthlyTrendChartInstance.destroy();
    monthlyTrendChartInstance = null;
  }

  if (!expenses || expenses.length === 0) {
    showChartEmptyState(canvas, 'No transaction data available.');
    return;
  }
  clearChartEmptyState(canvas);

  // Group by Year-Month (e.g. '2026-10')
  const monthlyData = {};

  expenses.forEach(item => {
    if (!item.expense_date) return;
    const monthKey = item.expense_date.substring(0, 7); // 'YYYY-MM'
    if (!monthlyData[monthKey]) {
      monthlyData[monthKey] = { expense: 0, income: 0 };
    }
    const amt = Number(item.amount) || 0;
    if (item.type === 'Income') {
      monthlyData[monthKey].income += amt;
    } else {
      monthlyData[monthKey].expense += amt;
    }
  });

  const sortedMonths = Object.keys(monthlyData).sort();
  const displayLabels = sortedMonths.map(m => {
    const [year, month] = m.split('-');
    const date = new Date(year, parseInt(month) - 1, 1);
    return date.toLocaleDateString('en-IN', { month: 'short', year: 'numeric' });
  });

  const expenseValues = sortedMonths.map(m => monthlyData[m].expense);
  const incomeValues = sortedMonths.map(m => monthlyData[m].income);

  monthlyTrendChartInstance = new Chart(canvas, {
    type: 'bar',
    data: {
      labels: displayLabels,
      datasets: [
        {
          label: 'Expenses',
          data: expenseValues,
          backgroundColor: '#ef4444',
          borderRadius: 6
        },
        {
          label: 'Income',
          data: incomeValues,
          backgroundColor: '#10b981',
          borderRadius: 6
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      scales: {
        y: {
          beginAtZero: true,
          ticks: {
            callback: value => '₹' + value.toLocaleString('en-IN')
          },
          grid: { color: '#f1f5f9' }
        },
        x: {
          grid: { display: false }
        }
      },
      plugins: {
        legend: {
          position: 'top',
          labels: { boxWidth: 12, padding: 12 }
        },
        tooltip: {
          callbacks: {
            label: function(context) {
              return ` ${context.dataset.label}: ${formatCurrency(context.parsed.y)}`;
            }
          }
        }
      }
    }
  });
}

/**
 * Render Bar/Pie chart of Assets distribution by category
 */
export function renderAssetCategoryChart(canvasId, assets) {
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;

  if (assetCatChartInstance) {
    assetCatChartInstance.destroy();
    assetCatChartInstance = null;
  }

  if (!assets || assets.length === 0) {
    showChartEmptyState(canvas, 'No asset records registered yet.');
    return;
  }
  clearChartEmptyState(canvas);

  const catVal = {};
  assets.forEach(a => {
    const cat = a.category || 'General';
    const val = Number(a.purchase_price) || 0;
    catVal[cat] = (catVal[cat] || 0) + val;
  });

  const labels = Object.keys(catVal);
  const data = Object.values(catVal);

  assetCatChartInstance = new Chart(canvas, {
    type: 'pie',
    data: {
      labels,
      datasets: [{
        data,
        backgroundColor: CHART_COLORS.slice(0, labels.length),
        borderWidth: 2,
        borderColor: '#ffffff'
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { position: 'bottom', labels: { boxWidth: 12, padding: 12 } },
        tooltip: {
          callbacks: {
            label: context => ` ${context.label}: ${formatCurrency(context.parsed)}`
          }
        }
      }
    }
  });
}

function showChartEmptyState(canvas, message) {
  const parent = canvas.parentElement;
  let emptyMsg = parent.querySelector('.chart-empty-placeholder');
  if (!emptyMsg) {
    emptyMsg = document.createElement('div');
    emptyMsg.className = 'chart-empty-placeholder text-center text-muted font-medium';
    emptyMsg.style.display = 'flex';
    emptyMsg.style.alignItems = 'center';
    emptyMsg.style.justifyContent = 'center';
    emptyMsg.style.height = '100%';
    emptyMsg.style.minHeight = '200px';
    parent.appendChild(emptyMsg);
  }
  emptyMsg.textContent = message;
  emptyMsg.style.display = 'flex';
  canvas.style.display = 'none';
}

function clearChartEmptyState(canvas) {
  const parent = canvas.parentElement;
  const emptyMsg = parent.querySelector('.chart-empty-placeholder');
  if (emptyMsg) {
    emptyMsg.style.display = 'none';
  }
  canvas.style.display = 'block';
}
