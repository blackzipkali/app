import re

def validate_iban(iban: str) -> bool:
    """Validate Turkish IBAN - same as backend"""
    iban = iban.replace(' ', '').upper()
    # Turkish IBAN format: TR + 2 check digits + 5 bank code + 16 account number
    return bool(re.match(r'^TR\d{2}\d{5}\d{16}$', iban))

# Test different IBAN formats
test_ibans = [
    'TR330006100519786457841326',  # 26 chars: TR + 2 + 5 + 16
    'TR123456789012345678901234',  # 26 chars: TR + 2 + 5 + 16  
    'TR1234567890123456789012345', # 27 chars - too long
    'TR12345678901234567890123',   # 25 chars - too short
    'TR000001000000000000000001',  # 26 chars: TR + 2 + 5 + 16
]

for iban in test_ibans:
    result = validate_iban(iban)
    print(f"IBAN: {iban} (length: {len(iban)}) -> Valid: {result}")