const XLSX = require('xlsx');
const fs = require('fs');
const path = require('path');

const wb = XLSX.readFile('C:\\Users\\Chishiba Chembo\\Downloads\\Claude Projects\\APEX\\APEX 2 - Sample Data.xlsx');
const months = [
  'January 2025','February 2025','March 2025','April 2025','May 2025','June 2025',
  'July 2025','August 2025','September 2025','October 2025','November 2025','December 2025'
];

function excelDate(s) {
  // 2025-01-01 = 45658, 2025-12-31 = 46022 in Excel serial
  if (!s || typeof s !== 'number' || s < 45658 || s > 46022) return null;
  // Must be integer (dates don't have decimals)
  if (s !== Math.floor(s)) return null;
  const d = new Date((s - 25569) * 86400000);
  const iso = d.toISOString().split('T')[0];
  if (iso >= '2025-01-01' && iso <= '2025-12-31') return iso;
  return null;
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

const isSaleType = (t) => mapSaleType(t) !== null;
const isSkipRow = (t) => {
  if (!t) return true;
  const u = t.toUpperCase().trim();
  return u === '' || u === 'TOTAL' || u.startsWith('NOTE') || u.startsWith('PLEASE') || u.startsWith('NKTE') || u.startsWith('EXTRA');
};

const allDailySales = {};

months.forEach(sheetName => {
  const data = XLSX.utils.sheet_to_json(wb.Sheets[sheetName], { header: 1 });
  if (!data || data.length < 3) return;

  // Step 1: Find ALL rows containing date serials
  const dateRows = [];
  for (let r = 0; r < data.length; r++) {
    const row = data[r];
    if (!row) continue;
    const dates = [];
    for (let c = 0; c < row.length; c++) {
      const d = excelDate(row[c]);
      if (d) dates.push({ col: c, date: d });
    }
    if (dates.length > 0) dateRows.push({ row: r, dates });
  }

  // Step 2: For each date row, find the SALE header row (within 3 rows below)
  dateRows.forEach((dateRow, dri) => {
    const endRow = dri < dateRows.length - 1 ? dateRows[dri + 1].row : data.length;

    // Find header row with SALE/QTY/AMOUNT
    let headerRow = -1;
    for (let r = dateRow.row; r <= Math.min(dateRow.row + 3, data.length - 1); r++) {
      const row = data[r];
      if (!row) continue;
      const join = row.map(c => String(c || '').toUpperCase()).join('|');
      if (join.includes('SALE') && join.includes('QTY')) {
        headerRow = r;
        break;
      }
    }
    if (headerRow < 0) return;

    // Step 3: For each date in this row, find SALE column position
    dateRow.dates.forEach(dc => {
      const hRow = data[headerRow];
      // The SALE column can be at dc.col, dc.col+1, or dc.col+2 (for April's Column 1 offset)
      let saleCol = -1;
      for (let off = 0; off <= 2; off++) {
        const idx = dc.col + off;
        if (hRow && hRow[idx] && String(hRow[idx]).toUpperCase().trim() === 'SALE') {
          saleCol = idx;
          break;
        }
      }
      // Also check if SALE is at dc.col - 1 (some sheets have date 1 col right of SALE header)
      if (saleCol < 0 && hRow && hRow[dc.col - 1] && String(hRow[dc.col - 1]).toUpperCase().trim() === 'SALE') {
        saleCol = dc.col - 1;
      }
      if (saleCol < 0) {
        // Fallback: assume SALE is at dc.col
        saleCol = dc.col;
      }

      // Find QTY and AMOUNT columns relative to SALE
      let qtyCol = saleCol + 1;
      let amtCol = saleCol + 2;
      let expNameCol = saleCol + 3;
      let expAmtCol = saleCol + 4;

      // Verify from header row
      if (hRow) {
        for (let c = saleCol + 1; c <= saleCol + 3; c++) {
          const h = String(hRow[c] || '').toUpperCase().trim();
          if (h === 'QTY') qtyCol = c;
          if (h === 'AMOUNT' && c < saleCol + 4) amtCol = c;
          if (h === 'EXPENSE') expNameCol = c;
          if (h === 'AMOUNT 2' || (h === 'AMOUNT' && c > saleCol + 2)) expAmtCol = c;
        }
      }

      if (!allDailySales[dc.date]) {
        allDailySales[dc.date] = { date: dc.date, sales: [], expenses: [] };
      }
      const day = allDailySales[dc.date];

      for (let r = headerRow + 1; r < endRow; r++) {
        const row = data[r];
        if (!row) continue;

        const cellVal = row[saleCol];
        if (cellVal && typeof cellVal === 'string') {
          const cellStr = cellVal.trim();
          const upper = cellStr.toUpperCase();

          if (!isSkipRow(upper)) {
            const mapped = mapSaleType(upper);
            if (mapped) {
              const qty = Number(row[qtyCol]) || 0;
              // Amount might be in qtyCol+1 if QTY column has data
              let amt = Number(row[amtCol]) || 0;
              // Some rows have QTY in one col and AMOUNT right after
              if (qty > 0 && amt === 0 && row[qtyCol + 1]) {
                amt = Number(row[qtyCol + 1]) || 0;
              }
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
            }
          }
        }

        // Parse expense from same row
        const expName = row[expNameCol];
        const expAmt = Number(row[expAmtCol]) || 0;
        if (expName && typeof expName === 'string' && expAmt > 0) {
          const en = expName.trim();
          const eu = en.toUpperCase();
          if (en && !['EXPENSE', 'AMOUNT 2', 'AMOUNT', 'COLUMN 6'].includes(eu)) {
            day.expenses.push({ name: en, amount: expAmt });
          }
        }
      }
    });
  });
});

const dailySalesArr = Object.values(allDailySales)
  .filter(d => d.sales.length > 0)
  .sort((a, b) => a.date.localeCompare(b.date));

// Validation
console.log(`Parsed ${dailySalesArr.length} unique days`);

const byMonth = {};
dailySalesArr.forEach(d => {
  const m = d.date.substring(0, 7);
  if (!byMonth[m]) byMonth[m] = { days: 0, qty: 0, revenue: 0, expenses: 0 };
  byMonth[m].days++;
  d.sales.forEach(s => { byMonth[m].qty += s.qty; byMonth[m].revenue += s.amount; });
  d.expenses.forEach(e => { byMonth[m].expenses += e.amount; });
});

console.log('\nMonthly breakdown:');
let totalRev = 0, totalExp = 0;
Object.entries(byMonth).sort().forEach(([m, v]) => {
  console.log(`  ${m}: ${v.days} days, ${v.qty.toLocaleString()} units, K${v.revenue.toLocaleString()} rev, K${v.expenses.toLocaleString()} exp`);
  totalRev += v.revenue;
  totalExp += v.expenses;
});
console.log(`\nTotal: K${totalRev.toLocaleString()} revenue, K${totalExp.toLocaleString()} expenses`);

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

// Expense categories
const byExpCat = {};
dailySalesArr.forEach(d => {
  d.expenses.forEach(e => {
    const cat = e.name.trim().toLowerCase();
    if (!byExpCat[cat]) byExpCat[cat] = 0;
    byExpCat[cat] += e.amount;
  });
});
console.log('\nExpense categories:');
Object.entries(byExpCat).sort((a, b) => b[1] - a[1]).slice(0, 15).forEach(([k, v]) => {
  console.log(`  ${k}: K${v.toLocaleString()}`);
});

fs.writeFileSync(path.join(__dirname, 'parsed-sales-v2.json'), JSON.stringify(dailySalesArr, null, 2));
console.log('\nSaved parsed-sales-v2.json');
