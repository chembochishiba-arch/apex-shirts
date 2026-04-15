const XLSX = require('xlsx');
const fs = require('fs');
const path = require('path');

const wb = XLSX.readFile('C:\\Users\\Chishiba Chembo\\Downloads\\Claude Projects\\APEX\\APEX 2 - Sample Data.xlsx');
const months = [
  'January 2025','February 2025','March 2025','April 2025','May 2025','June 2025',
  'July 2025','August 2025','September 2025','October 2025','November 2025','December 2025'
];

function excelDate(s) {
  if (!s || typeof s !== 'number' || s < 45658 || s > 46022 || s !== Math.floor(s)) return null;
  const d = new Date((s - 25569) * 86400000);
  return d.toISOString().split('T')[0];
}

function mapSaleType(t) {
  t = t.toUpperCase().trim();
  if (t === 'RN RETAIL') return { product: 'Round Neck', orderType: 'retail', price: 75 };
  if (t === 'RN ORDER') return { product: 'Round Neck', orderType: 'wholesale', price: 70 };
  if (t === 'RN RETAIL PROMO') return { product: 'Round Neck Promo', orderType: 'retail', price: 68 };
  if (t === 'RN ORDER PROMO') return { product: 'Round Neck Promo', orderType: 'wholesale', price: 65 };
  if (t === 'RN 180G' || t === 'RN 180 GSM') return { product: 'Round Neck 180G', orderType: 'retail', price: 65 };
  if (t === 'RN 160 GSM') return { product: 'Round Neck 160G', orderType: 'retail', price: 55 };
  if (t === 'GOLF RETAIL') return { product: 'Golf', orderType: 'retail', price: 150 };
  if (t === 'GOLF ORDER') return { product: 'Golf', orderType: 'wholesale', price: 145 };
  if (t === 'GOLF RETAL PROM' || t === 'GOLF RETAIL PROMO') return { product: 'Golf Promo', orderType: 'retail', price: 130 };
  if (t === 'CAPS') return { product: 'Cap', orderType: 'retail', price: 30 };
  if (t === 'KIDS') return { product: 'Kids', orderType: 'retail', price: 65 };
  return null;
}

const SKIP_ROWS = new Set([
  'TOTAL', 'TOTAL REVENUE', 'CASH AT HAND', 'CASH ON MOBILE',
  'TRANSACTED', 'TRANSACTED  TO BANK', 'TRANSACTED  TO MTN', 'TRANSACTED  TO AIRTEL',
  'OUTSTANDING BALANCE', 'CLEARED BALANCE', 'UPFRONT PAYMENT',
  'FLEX', 'PRINTING', 'RN 160 GSM', ''
]);

const allDailySales = {};

months.forEach(sheetName => {
  const data = XLSX.utils.sheet_to_json(wb.Sheets[sheetName], { header: 1 });
  if (!data || data.length < 3) return;

  // Build a date map: for every cell in the sheet that's a valid date serial,
  // record its position (row, col)
  const dateCells = [];
  for (let r = 0; r < data.length; r++) {
    const row = data[r];
    if (!row) continue;
    for (let c = 0; c < row.length; c++) {
      const d = excelDate(row[c]);
      if (d) dateCells.push({ row: r, col: c, date: d });
    }
  }

  // Find all header rows (rows containing "SALE" text)
  const headerRows = [];
  for (let r = 0; r < data.length; r++) {
    const row = data[r];
    if (!row) continue;
    for (let c = 0; c < row.length; c++) {
      if (row[c] && String(row[c]).toUpperCase().trim() === 'SALE') {
        headerRows.push(r);
        break;
      }
    }
  }

  // For each header row, find ALL SALE columns and their associated date
  headerRows.forEach((hr, hri) => {
    const hRow = data[hr];
    const nextHr = hri < headerRows.length - 1 ? headerRows[hri + 1] : data.length;

    // Find all SALE columns
    const saleColumns = [];
    for (let c = 0; c < hRow.length; c++) {
      if (hRow[c] && String(hRow[c]).toUpperCase().trim() === 'SALE') {
        let qtyCol = -1, amtCol = -1, expNameCol = -1, expAmtCol = -1;
        for (let cc = c + 1; cc <= c + 5 && cc < hRow.length; cc++) {
          const h = String(hRow[cc] || '').toUpperCase().trim();
          if (h === 'QTY' && qtyCol < 0) qtyCol = cc;
          if (h === 'AMOUNT') {
            if (amtCol < 0) { amtCol = cc; }
            else if (expAmtCol < 0) { expAmtCol = cc; }
          }
          if (h === 'AMOUNT 2' && expAmtCol < 0) expAmtCol = cc;
          if (h === 'EXPENSE' && expNameCol < 0) expNameCol = cc;
        }
        if (qtyCol < 0) qtyCol = c + 1;
        if (amtCol < 0) amtCol = c + 2;
        saleColumns.push({ saleCol: c, qtyCol, amtCol, expNameCol, expAmtCol });
      }
    }

    saleColumns.forEach(sc => {
      // Find date: look in dateCells for one near this column, within 4 rows above
      let dateStr = null;
      for (const dc of dateCells) {
        if (dc.row >= hr - 4 && dc.row <= hr &&
            dc.col >= sc.saleCol - 2 && dc.col <= sc.saleCol + 2) {
          dateStr = dc.date;
          break;
        }
      }
      if (!dateStr) return;

      if (!allDailySales[dateStr]) {
        allDailySales[dateStr] = { date: dateStr, sales: [], expenses: [] };
      }
      const day = allDailySales[dateStr];

      for (let r = hr + 1; r < nextHr; r++) {
        const row = data[r];
        if (!row) continue;

        const cellVal = row[sc.saleCol];
        if (!cellVal || typeof cellVal !== 'string') continue;

        const upper = cellVal.trim().toUpperCase();
        if (SKIP_ROWS.has(upper) || upper.startsWith('TRANSACTED') ||
            upper.startsWith('NOTE') || upper.startsWith('PLEASE') ||
            upper.startsWith('EXTRA') || upper.startsWith('NKTE')) continue;

        const mapped = mapSaleType(upper);
        if (!mapped) continue;

        const qty = Number(row[sc.qtyCol]) || 0;
        const amt = Number(row[sc.amtCol]) || 0;
        if (qty > 0 && amt > 0) {
          day.sales.push({
            type: upper,
            product: mapped.product,
            orderType: mapped.orderType,
            unitPrice: mapped.price,
            qty,
            amount: amt,
          });
        }

        // Only parse expenses on valid product rows
        if (sc.expNameCol >= 0 && sc.expAmtCol >= 0) {
          const expName = row[sc.expNameCol];
          const expAmt = Number(row[sc.expAmtCol]) || 0;
          if (expName && typeof expName === 'string' && expAmt > 0 && expAmt <= 5000) {
            const en = expName.trim();
            const eu = en.toUpperCase();
            if (!['EXPENSE', 'AMOUNT 2', 'AMOUNT', 'COLUMN 6', 'TOTAL', ''].includes(eu)) {
              day.expenses.push({ name: en, amount: expAmt });
            }
          }
        }
      }
    });
  });
});

const dailySalesArr = Object.values(allDailySales)
  .filter(d => d.sales.length > 0)
  .sort((a, b) => a.date.localeCompare(b.date));

console.log(`Parsed ${dailySalesArr.length} unique days`);

const byMonth = {};
dailySalesArr.forEach(d => {
  const m = d.date.substring(0, 7);
  if (!byMonth[m]) byMonth[m] = { days: 0, qty: 0, revenue: 0, expenses: 0 };
  byMonth[m].days++;
  d.sales.forEach(s => { byMonth[m].qty += s.qty; byMonth[m].revenue += s.amount; });
  d.expenses.forEach(e => { byMonth[m].expenses += e.amount; });
});

// Corrected Excel totals (verified by summing TOTAL REVENUE cells, excluding grand totals)
const excelTotals = {
  '2025-01': 53150, '2025-02': 139985, '2025-03': 395962, '2025-04': 133639,
  '2025-05': 206185, '2025-06': 149665, '2025-07': 265070, '2025-08': 305384,
  '2025-09': 227640, '2025-10': 639550, '2025-11': 173310, '2025-12': 449495
};

console.log('\nMonthly comparison:');
let totalRev = 0, totalExp = 0, totalExcel = 0;
Object.entries(byMonth).sort().forEach(([m, v]) => {
  totalRev += v.revenue;
  totalExp += v.expenses;
  const excelVal = excelTotals[m] || 0;
  totalExcel += excelVal;
  const pct = excelVal > 0 ? ((v.revenue / excelVal) * 100).toFixed(1) : '?';
  console.log(`  ${m}: ${v.days} days, K${v.revenue.toLocaleString()} (${pct}% of K${excelVal.toLocaleString()}), K${v.expenses.toLocaleString()} exp`);
});
console.log(`\nTotal: K${totalRev.toLocaleString()} rev (${((totalRev/totalExcel)*100).toFixed(1)}% of K${totalExcel.toLocaleString()}), K${totalExp.toLocaleString()} exp`);

// Product breakdown
const byProduct = {};
dailySalesArr.forEach(d => {
  d.sales.forEach(s => {
    if (!byProduct[s.product]) byProduct[s.product] = { qty: 0, revenue: 0 };
    byProduct[s.product].qty += s.qty;
    byProduct[s.product].revenue += s.amount;
  });
});
console.log('\nProduct breakdown:');
Object.entries(byProduct).sort((a, b) => b[1].revenue - a[1].revenue).forEach(([k, v]) => {
  console.log(`  ${k}: ${v.qty.toLocaleString()} units, K${v.revenue.toLocaleString()}`);
});

// Top expense categories
const byExpCat = {};
dailySalesArr.forEach(d => {
  d.expenses.forEach(e => {
    const cat = e.name.trim().toLowerCase().replace(/\s+/g, ' ');
    if (!byExpCat[cat]) byExpCat[cat] = 0;
    byExpCat[cat] += e.amount;
  });
});
console.log('\nTop expense categories:');
Object.entries(byExpCat).sort((a, b) => b[1] - a[1]).slice(0, 20).forEach(([k, v]) => {
  console.log(`  ${k}: K${v.toLocaleString()}`);
});

fs.writeFileSync(path.join(__dirname, 'parsed-sales-final.json'), JSON.stringify(dailySalesArr, null, 2));
console.log('\nSaved parsed-sales-final.json');
