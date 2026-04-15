const XLSX = require('xlsx');
const wb = XLSX.readFile('C:\\Users\\Chishiba Chembo\\Downloads\\Claude Projects\\APEX\\APEX 2 - Sample Data.xlsx');

const months = [
  'January 2025','February 2025','March 2025','April 2025','May 2025','June 2025',
  'July 2025','August 2025','September 2025','October 2025','November 2025','December 2025'
];

// For each sheet, find TOTAL REVENUE rows and sum all numeric values on those rows
months.forEach(sheetName => {
  const data = XLSX.utils.sheet_to_json(wb.Sheets[sheetName], { header: 1 });
  if (!data) return;

  let totalRevenue = 0;
  let totalExpense = 0;
  let revenueBreakdown = [];

  for (let r = 0; r < data.length; r++) {
    const row = data[r];
    if (!row) continue;

    // Find TOTAL REVENUE text in any cell
    for (let c = 0; c < row.length; c++) {
      if (row[c] && String(row[c]).toUpperCase().trim() === 'TOTAL REVENUE') {
        // The amount is typically in c+2 (e.g. col 0 has text, col 2 has value)
        const val = Number(row[c + 2]) || 0;
        if (val > 0) {
          totalRevenue += val;
          revenueBreakdown.push(`R${r}C${c+2}=${val}`);
        }
      }
      // Also look for the final TOTAL row (which has expense totals)
      // The last TOTAL row in each block has format: TOTAL | _ | revenue | _ | expense
      if (row[c] && String(row[c]).toUpperCase().trim() === 'TOTAL' && c === 0) {
        // Check if this is the "grand total" row for a block (has expense amount at c+4)
        const expVal = Number(row[c + 4]) || 0;
        // Only count if there's also a revenue value (to distinguish from sub-totals)
        const revVal = Number(row[c + 2]) || 0;
        if (expVal > 0 && revVal > 0) {
          // This is likely the bottom TOTAL row with expense amounts
        }
      }
    }
  }

  // Alternative: sum the "TOTAL" rows that appear at block-end (row 22, 48, 75, etc.)
  // These have the expense totals at offset+4
  let totalExpenseAlt = 0;
  for (let r = 0; r < data.length; r++) {
    const row = data[r];
    if (!row) continue;
    for (let c = 0; c < row.length; c++) {
      if (row[c] && String(row[c]).toUpperCase().trim() === 'TOTAL') {
        // Check row below for non-data rows (like CASH AT HAND, etc.)
        // The block-end TOTAL rows are after UPFRONT PAYMENT
        // Check if row-5 exists and has TRANSACTED or CASH
        const expVal = Number(row[c + 4]) || Number(row[c + 5]) || 0;
        // Check if this TOTAL row is a "summary" (has values at c+2 and c+4)
        // We need to distinguish block-end TOTALs from sub-TOTALs
        // Block-end TOTALs typically have the pattern: TOTAL | _ | amount | _ | expense_total
        // They appear after UPFRONT PAYMENT rows
        if (r > 5 && data[r-1]) {
          const prevRow = data[r-1];
          const prevText = String(prevRow[c] || '').toUpperCase().trim();
          if (prevText === 'UPFRONT PAYMENT') {
            if (expVal > 0) totalExpenseAlt += expVal;
          }
        }
      }
    }
  }

  console.log(`${sheetName}: K${totalRevenue.toLocaleString()} revenue, K${totalExpenseAlt.toLocaleString()} expenses`);
  console.log(`  Revenue details: ${revenueBreakdown.join(', ')}`);
});
