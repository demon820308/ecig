import urllib.request
import json
import prepare_history

records = prepare_history.all_records
url = 'https://ecig-sales-generator.zwbigi.workers.dev/api/records/batch'

headers = {
    'Content-Type': 'application/json',
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
}

chunk_size = 50
total_synced = 0

print(f"Beginning upload of {len(records)} records...")

for i in range(0, len(records), chunk_size):
    chunk = records[i:i + chunk_size]
    data = json.dumps({'records': chunk}).encode('utf-8')
    req = urllib.request.Request(url, data=data, headers=headers)
    with urllib.request.urlopen(req) as resp:
        res = json.loads(resp.read().decode('utf-8'))
        count = res.get('count', 0)
        total_synced += count
        print(f"Batch {i//chunk_size + 1}: uploaded {count} records")

print(f"\nALL DONE! Successfully synced {total_synced} records to Cloudflare D1!")
