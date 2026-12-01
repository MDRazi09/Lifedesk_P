/**
 * LifeDesk - Demo Mode & Example Dataset Provider
 * Provides rich, realistic mock data for exploring LifeDesk without touching Supabase personal data.
 */

const INITIAL_DEMO_EXPENSES = [
  {
    expense_id: 'demo-exp-1',
    amount: 15000,
    type: 'Expense',
    category: 'Rent',
    expense_date: '2026-11-01',
    payment_mode: 'Net Banking',
    note: 'Monthly flat rent - November'
  },
  {
    expense_id: 'demo-exp-2',
    amount: 65000,
    type: 'Income',
    category: 'Salary',
    expense_date: '2026-11-01',
    payment_mode: 'Net Banking',
    note: 'Monthly salary credited'
  },
  {
    expense_id: 'demo-exp-3',
    amount: 3450,
    type: 'Expense',
    category: 'Groceries',
    expense_date: '2026-11-04',
    payment_mode: 'UPI',
    note: 'Monthly provisions from DMart'
  },
  {
    expense_id: 'demo-exp-4',
    amount: 1200,
    type: 'Expense',
    category: 'Fuel',
    expense_date: '2026-11-07',
    payment_mode: 'UPI',
    note: 'Petrol for bike'
  },
  {
    expense_id: 'demo-exp-5',
    amount: 999,
    type: 'Expense',
    category: 'Internet',
    expense_date: '2026-11-10',
    payment_mode: 'UPI',
    note: 'JioFiber high-speed broadband'
  },
  {
    expense_id: 'demo-exp-6',
    amount: 1850,
    type: 'Expense',
    category: 'Dining Out',
    expense_date: '2026-11-14',
    payment_mode: 'Credit Card',
    note: 'Weekend dinner with friends'
  },
  {
    expense_id: 'demo-exp-7',
    amount: 2500,
    type: 'Expense',
    category: 'Maintenance',
    expense_date: '2026-11-18',
    payment_mode: 'UPI',
    note: 'Bike general servicing & oil change'
  }
];

const INITIAL_DEMO_ASSETS = [
  {
    asset_id: 'demo-ast-1',
    asset_name: 'MacBook Air M2 (16GB, 512GB)',
    category: 'Electronics',
    purchase_date: '2024-03-15',
    purchase_price: 114900,
    warranty_end_date: '2027-03-15',
    notes: 'Space Grey - AppleCare+ covered'
  },
  {
    asset_id: 'demo-ast-2',
    asset_name: 'Royal Enfield Meteor 350',
    category: 'Vehicle',
    purchase_date: '2023-06-20',
    purchase_price: 215000,
    warranty_end_date: '2026-06-20',
    notes: 'Stellar Black, Reg: MH-12-AB-1234'
  },
  {
    asset_id: 'demo-ast-3',
    asset_name: 'Sony Bravia 55" 4K Google TV',
    category: 'Home Appliance',
    purchase_date: '2024-01-10',
    purchase_price: 62000,
    warranty_end_date: '2026-12-10',
    notes: 'Living room wall mount, KD-55X74L'
  },
  {
    asset_id: 'demo-ast-4',
    asset_name: 'Apple iPad 10th Gen',
    category: 'Electronics',
    purchase_date: '2023-11-20',
    purchase_price: 38900,
    warranty_end_date: '2024-11-20',
    notes: 'Blue finish - standard 1yr warranty expired'
  }
];

const INITIAL_DEMO_DOCUMENTS = [
  {
    document_id: 'demo-doc-1',
    document_name: 'Passport (Republic of India)',
    category: 'Travel',
    issue_date: '2020-04-12',
    expiry_date: '2030-04-11',
    notes: '10-Year Adult validity, Pune RPO',
    file_name: 'passport_preview.png',
    file_type: 'image/png'
  },
  {
    document_id: 'demo-doc-2',
    document_name: 'Driving Licence (MCWG + LMV)',
    category: 'Vehicle',
    issue_date: '2021-08-10',
    expiry_date: '2041-08-09',
    notes: 'DL No: MH-12-2021004921',
    file_name: 'driving_licence.png',
    file_type: 'image/png'
  },
  {
    document_id: 'demo-doc-3',
    document_name: 'Star Health Comprehensive Insurance',
    category: 'Insurance',
    issue_date: '2025-12-05',
    expiry_date: '2026-12-04',
    notes: 'Policy #SH-492042 - Sum Insured ₹10 Lakhs',
    file_name: 'health_policy.pdf',
    file_type: 'application/pdf'
  },
  {
    document_id: 'demo-doc-4',
    document_name: 'Bike PUC Certificate',
    category: 'Vehicle',
    issue_date: '2026-05-15',
    expiry_date: '2026-11-15',
    notes: 'Emission certificate expired 6 days ago',
    file_name: 'puc_certificate.png',
    file_type: 'image/png'
  }
];

const INITIAL_DEMO_BILLS = [
  {
    bill_id: 'demo-bill-1',
    bill_name: 'Flat Electricity Bill (MSEDCL)',
    amount: 2150,
    due_date: '2026-11-28',
    status: 'Pending',
    category: 'Utilities',
    notes: 'Consumer #0492819402'
  },
  {
    bill_id: 'demo-bill-2',
    bill_name: 'JioFiber Broadband',
    amount: 999,
    due_date: '2026-11-25',
    status: 'Pending',
    category: 'Internet',
    notes: 'Auto-debit scheduled'
  },
  {
    bill_id: 'demo-bill-3',
    bill_name: 'HDFC Personal Health EMI',
    amount: 1850,
    due_date: '2026-11-05',
    status: 'Paid',
    category: 'EMI',
    notes: 'Paid via Net Banking on 5th'
  },
  {
    bill_id: 'demo-bill-4',
    bill_name: 'Netflix Premium 4K',
    amount: 649,
    due_date: '2026-11-12',
    status: 'Paid',
    category: 'Subscription',
    notes: 'Monthly recurring subscription'
  }
];

const INITIAL_DEMO_REMINDERS = [
  {
    reminder_id: 'demo-rem-1',
    title: 'Renew Bike PUC Certificate at Petrol Pump',
    due_date: '2026-11-23',
    priority: 'High',
    status: 'Pending',
    notes: 'Required before highway travel'
  },
  {
    reminder_id: 'demo-rem-2',
    title: 'Pay Electricity bill before late fee date',
    due_date: '2026-11-28',
    priority: 'High',
    status: 'Pending',
    notes: 'Check online portal for early payment discount'
  },
  {
    reminder_id: 'demo-rem-3',
    title: 'Submit Semester Integrated Project Report',
    due_date: '2026-11-30',
    priority: 'Medium',
    status: 'Pending',
    notes: 'Include DBMS 3NF schema, FSD demo and EDA notebook'
  },
  {
    reminder_id: 'demo-rem-4',
    title: 'Schedule quarterly dental checkup',
    due_date: '2026-11-15',
    priority: 'Low',
    status: 'Completed',
    notes: 'Completed clinic visit'
  }
];

const INITIAL_DEMO_MAINTENANCE = [
  {
    maintenance_id: 'demo-maint-1',
    asset_id: 'demo-ast-2',
    service_date: '2026-11-18',
    description: 'Motul 7100 Engine oil replacement, chain cleaning & front brake pads',
    cost: 2500
  },
  {
    maintenance_id: 'demo-maint-2',
    asset_id: 'demo-ast-1',
    service_date: '2026-08-10',
    description: 'Keyboard & display cleaning at authorised Apple service center',
    cost: 800
  }
];

// In-memory demo store to isolate sample exploration
let demoState = {
  active: false,
  expenses: JSON.parse(JSON.stringify(INITIAL_DEMO_EXPENSES)),
  assets: JSON.parse(JSON.stringify(INITIAL_DEMO_ASSETS)),
  documents: JSON.parse(JSON.stringify(INITIAL_DEMO_DOCUMENTS)),
  bills: JSON.parse(JSON.stringify(INITIAL_DEMO_BILLS)),
  reminders: JSON.parse(JSON.stringify(INITIAL_DEMO_REMINDERS)),
  maintenance: JSON.parse(JSON.stringify(INITIAL_DEMO_MAINTENANCE))
};

export function isDemoMode() {
  return demoState.active;
}

export function enableDemoMode() {
  demoState.active = true;
  // Reset demo data to fresh copy
  demoState.expenses = JSON.parse(JSON.stringify(INITIAL_DEMO_EXPENSES));
  demoState.assets = JSON.parse(JSON.stringify(INITIAL_DEMO_ASSETS));
  demoState.documents = JSON.parse(JSON.stringify(INITIAL_DEMO_DOCUMENTS));
  demoState.bills = JSON.parse(JSON.stringify(INITIAL_DEMO_BILLS));
  demoState.reminders = JSON.parse(JSON.stringify(INITIAL_DEMO_REMINDERS));
  demoState.maintenance = JSON.parse(JSON.stringify(INITIAL_DEMO_MAINTENANCE));
}

export function disableDemoMode() {
  demoState.active = false;
}

export function getDemoData() {
  return demoState;
}

// In-memory mutation helpers for Demo Mode
export function addDemoExpense(item) {
  item.expense_id = 'demo-exp-' + Date.now();
  demoState.expenses.unshift(item);
  return item;
}

export function updateDemoExpense(item) {
  const idx = demoState.expenses.findIndex(x => x.expense_id === item.expense_id);
  if (idx !== -1) demoState.expenses[idx] = { ...demoState.expenses[idx], ...item };
}

export function deleteDemoExpense(id) {
  demoState.expenses = demoState.expenses.filter(x => x.expense_id !== id);
}

export function addDemoAsset(item) {
  item.asset_id = 'demo-ast-' + Date.now();
  demoState.assets.unshift(item);
  return item;
}

export function updateDemoAsset(item) {
  const idx = demoState.assets.findIndex(x => x.asset_id === item.asset_id);
  if (idx !== -1) demoState.assets[idx] = { ...demoState.assets[idx], ...item };
}

export function deleteDemoAsset(id) {
  demoState.assets = demoState.assets.filter(x => x.asset_id !== id);
}

export function addDemoDocument(item) {
  item.document_id = 'demo-doc-' + Date.now();
  demoState.documents.unshift(item);
  return item;
}

export function updateDemoDocument(item) {
  const idx = demoState.documents.findIndex(x => x.document_id === item.document_id);
  if (idx !== -1) demoState.documents[idx] = { ...demoState.documents[idx], ...item };
}

export function deleteDemoDocument(id) {
  demoState.documents = demoState.documents.filter(x => x.document_id !== id);
}

export function addDemoBill(item) {
  item.bill_id = 'demo-bill-' + Date.now();
  demoState.bills.unshift(item);
  return item;
}

export function updateDemoBill(item) {
  const idx = demoState.bills.findIndex(x => x.bill_id === item.bill_id);
  if (idx !== -1) demoState.bills[idx] = { ...demoState.bills[idx], ...item };
}

export function deleteDemoBill(id) {
  demoState.bills = demoState.bills.filter(x => x.bill_id !== id);
}

export function addDemoReminder(item) {
  item.reminder_id = 'demo-rem-' + Date.now();
  demoState.reminders.unshift(item);
  return item;
}

export function updateDemoReminder(item) {
  const idx = demoState.reminders.findIndex(x => x.reminder_id === item.reminder_id);
  if (idx !== -1) demoState.reminders[idx] = { ...demoState.reminders[idx], ...item };
}

export function deleteDemoReminder(id) {
  demoState.reminders = demoState.reminders.filter(x => x.reminder_id !== id);
}

export function addDemoMaintenance(item) {
  item.maintenance_id = 'demo-maint-' + Date.now();
  demoState.maintenance.unshift(item);
  return item;
}

export function updateDemoMaintenance(item) {
  const idx = demoState.maintenance.findIndex(x => x.maintenance_id === item.maintenance_id);
  if (idx !== -1) demoState.maintenance[idx] = { ...demoState.maintenance[idx], ...item };
}

export function deleteDemoMaintenance(id) {
  demoState.maintenance = demoState.maintenance.filter(x => x.maintenance_id !== id);
}

