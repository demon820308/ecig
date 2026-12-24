import openpyxl
import random
import datetime

# --- Function Definitions ---

def generate_name():
    """Generates a random Chinese name (simplified example)."""
    # Example lists of common Chinese surnames and given names
    surnames = ['王', '李', '张', '刘', '陈', '杨', '黄', '赵', '吴', '周']
    given_names = ['伟', '芳', '秀', '英', '敏', '静', '丽', '强', '军', '波', '娜']
    given_names_two = ['鹏', '宇', '杰', '帅', '欣', '瑶', '琪', '峰', '刚', '梅']

    surname = random.choice(surnames)
    # Randomly choose between one or two character given names
    if random.random() < 0.7: # 70% chance of two characters
        given_name = random.choice(given_names) + random.choice(given_names_two)
    else: # 30% chance of one character
        given_name = random.choice(given_names)

    fullName = surname + given_name
    return fullName[:3] if len(fullName) > 3 else fullName

def generate_phone_number(prefixes):
    """Generates a fake phone number starting with one of the given prefixes."""
    prefix = random.choice(prefixes)
    # Generate remaining digits
    suffix = ''.join(random.choices('0123456789', k=11 - len(prefix)))
    return prefix + suffix

def generate_id_card(prefix="522724"):
    """Generates a fake ID card number starting with the specified prefix."""
    year_start = 1960
    year_end = 2005 # Assuming a reasonable birth year range

    # Generate a random date within the specified year range
    start_date_range = datetime.date(year_start, 1, 1)
    end_date_range = datetime.date(year_end, 12, 31)
    time_between_dates = end_date_range - start_date_range
    days_between_dates = time_between_dates.days
    random_number_of_days = random.randrange(days_between_dates + 1)
    random_date = start_date_range + datetime.timedelta(days=random_number_of_days)

    year = random_date.year
    month = random_date.month
    day = random_date.day

    # Format birth date as YYYYMMDD
    birth_date = f"{year:04d}{month:02d}{day:02d}"

    # Generate random 3 digits for sequence number
    sequence = f"{random.randint(1, 999):03d}"

    # Generate checksum (simplified: random digit or X)
    checksum = random.choice(list("0123456789X"))

    return f"{prefix}{birth_date}{sequence}{checksum}"

# --- Rest of the code (Configuration, Generate Data, Create Excel File) ---

# --- Configuration ---
output_filename = "Ecig销售记录.xlsx"
num_records = 30 # Number of rows to generate
phone_prefixes = [
    "1860854", "1868544", "1380854", "1388544",
    "1398544", "1390854", "1808544", "1800854"
]
id_prefix = "522724"
start_date = datetime.date(2024, 1, 15) # Starting date for the records

# --- Generate Data ---
data = []
# Add header row
data.append(["日期", "消费者姓名", "身份证号", "联系电话"])

for i in range(num_records):
    record_date = start_date + datetime.timedelta(days=i) # Increment date for each record
    name = generate_name() # This line calls the function
    id_num = generate_id_card(id_prefix)
    phone_num = generate_phone_number(phone_prefixes)

    data.append([record_date, name, id_num, phone_num])

# --- Create Excel File ---
try:
    workbook = openpyxl.Workbook()
    sheet = workbook.active
    sheet.title = "销售记录" # Optional: Set sheet title

    # Write data to the sheet
    for row_data in data:
        sheet.append(row_data)

    # Save the workbook
    workbook.save(output_filename)
    print(f"Successfully generated {output_filename}")

except Exception as e:
    print(f"An error occurred: {e}")
