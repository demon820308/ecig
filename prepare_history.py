import openpyxl, os, glob, re

folder = r'J:\桌面\电子烟'

# Load customer dictionary from generate_sales_data.py
import generate_sales_data
phone_to_cust = {c['联系电话']: c for c in generate_sales_data.customers_data}
name_to_cust = {c['姓名']: c for c in generate_sales_data.customers_data}

files = sorted(glob.glob(os.path.join(folder, '*.xlsx')))
all_records = []

for f in files:
    fname = os.path.basename(f)
    wb = openpyxl.load_workbook(f, data_only=True)
    rows = list(wb.active.iter_rows(values_only=True))[1:]
    
    for r in rows:
        if not r or not r[0]:
            continue
        date_str = str(r[0]).strip()
        m = re.match(r'(\d{4})[./-](\d{1,2})[./-](\d{1,2})', date_str)
        if not m:
            continue
        date_std = f"{m.group(1)}.{int(m.group(2)):02d}.{int(m.group(3)):02d}"
        
        # Skip trailing copy-paste error 2026.03.31 in April and May
        if ('2026-4' in fname or '2026-5' in fname) and date_std == '2026.03.31':
            continue
            
        # Avoid duplicate 2025.09 records between 8-9月 and 9月
        if '8月-9月' in fname and date_std.startswith('2025.09'):
            continue
            
        name = str(r[1]).strip() if r[1] else ''
        id_val = r[2]
        phone_val = str(r[3]).strip() if r[3] else ''
        phone_str = re.sub(r'\D', '', phone_val)
        
        # Clean ID
        if isinstance(id_val, float) or (isinstance(id_val, str) and 'e+' in id_val.lower()):
            if phone_str in phone_to_cust:
                id_card = phone_to_cust[phone_str]['身份证号']
            elif name in name_to_cust:
                id_card = name_to_cust[name]['身份证号']
            else:
                id_card = str(int(id_val))
        else:
            id_card = str(id_val).strip()
            
        all_records.append({
            'record_date': date_std,
            'customer_name': name,
            'id_card': id_card,
            'phone': phone_str
        })

# Sort records chronologically
all_records.sort(key=lambda x: x['record_date'])

sql_lines = ['-- 导入历史销售数据 (2025年6月 - 2026年6月)']
for r in all_records:
    d = r['record_date']
    n = r['customer_name'].replace("'", "''")
    i = r['id_card']
    p = r['phone']
    sql_lines.append(f"INSERT INTO sales_records (record_date, customer_name, id_card, phone) VALUES ('{d}', '{n}', '{i}', '{p}');")

with open('import_history.sql', 'w', encoding='utf-8') as f:
    f.write('\n'.join(sql_lines))

print(f"Generated import_history.sql with {len(all_records)} insert statements!")
