import generate_sales_data

four_char_custs = [c for c in generate_sales_data.customers_data if len(c['姓名']) == 4]
print(f"Total 4-character names found in customer list: {len(four_char_custs)}")
for c in four_char_custs:
    old_name = c['姓名']
    new_name = old_name[:-1]
    print(f"  {old_name} -> {new_name} (ID: {c['身份证号']})")
