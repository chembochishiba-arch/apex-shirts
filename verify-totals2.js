const XLSX = require('xlsx');
const wb = XLSX.readFile('C:\\Users\\Chishiba Chembo\\Downloads\\Claude Projects\\APEX\\APEX 2 - Sample Data.xlsx');

const months = [
  'January 2025','February 2025','March 2025','April 2025','May 2025','June 2025',
  'July 2025','August 2025','September 2025','October 2025','November 2025','December 2025'
];

// True approach: find the TOTAL REVENUE rows and read the numeric values
// by scanning 1-3 cells to the right of each TOTAL REVENUE text
months.forEach(sheetName => {
  const data = XLSX.utils.sheet_to_json(wb.Sheets[sheetName], { header: 1 });
  if (!data) return;

  let grandTotal = 0;
  const details = [];

  for (let r = 0; r < data.length; r++) {
    const row = data[r];
    if (!row) continue;

    for (let c = 0; c < row.length; c++) {
      if (row[c] && String(row[c]).toUpperCase().trim() === 'TOTAL REVENUE') {
        // Look for a number in next 1-4 columns
        let found = false;
        for (let off = 1; off <= 4; off++) {
          const val = Number(row[c + off]);
          if (val > 0) {
            // Skip values that look like they could be grand totals 
            // (positioned in an unusual column relative to block structure)
            details.push({ row: r, col: c + off, val });
            grandTotal += val;
            found = true;
            break;
          }
        }
      }
    }
  }

  // Check if last entry is a grand total (its value would be close to sum of others)
  if (details.length > 1) {
    const lastVal = details[details.length - 1].val;
    const sumWithout = grandTotal - lastVal;
    if (Math.abs(lastVal - sumWithout) < sumWithout * 0.05) {
      // Last value is likely a grand total - remove it
      console.log(`${sheetName}: K${sumWithout.toLocaleString()} (excluded grand total K${lastVal.toLocaleString()} at R${details[details.length-1].row})`);
      return;
    }
  }

  console.log(`${sheetName}: K${grandTotal.toLocaleString()} (${details.length} entries)`);
});
