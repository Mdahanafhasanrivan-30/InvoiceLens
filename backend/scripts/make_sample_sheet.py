"""Builds frontend/public/samples/invoice_sheet.xlsx: one invoice laid out the way a supplier
might send it as a spreadsheet (values from backend/eval_data/inv_002.json)."""
import json
import sys
from pathlib import Path

from openpyxl import Workbook
from openpyxl.styles import Font

src = json.loads(Path(sys.argv[1]).read_text())['expected']
out = Path(sys.argv[2])

wb = Workbook()
ws = wb.active
ws.title = 'Invoice'
rows = [
    [src['supplier_name']],
    ['INVOICE'],
    [],
    ['Invoice No:', src['invoice_number']],
    ['Date:', src['invoice_date']],
    ['Bill To:', src['customer_name']],
    ['Currency:', src['currency']],
    [],
    ['Description', 'Qty', 'Unit Price', 'Amount'],
]
for item in src['line_items']:
    rows.append([item['description'], float(item['quantity']), float(item['unit_price']), float(item['amount'])])
rows += [
    [],
    ['', '', 'Subtotal', float(src['subtotal'])],
    ['', '', 'Tax (5%)', float(src['tax'])],
    ['', '', 'Total', float(src['total'])],
]
for row in rows:
    ws.append(row)
ws['A1'].font = Font(bold=True, size=14)
ws['A2'].font = Font(bold=True)
for cell in ws[9]:
    cell.font = Font(bold=True)
ws.column_dimensions['A'].width = 28
for col in 'BCD':
    ws.column_dimensions[col].width = 12
wb.save(out)
print('saved', out)
