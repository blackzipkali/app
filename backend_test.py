import requests
import sys
import json
import io
from datetime import datetime

class BankingAPITester:
    def __init__(self, base_url="https://paytransfer-1.preview.emergentagent.com"):
        self.base_url = base_url
        self.api_url = f"{base_url}/api"
        self.tests_run = 0
        self.tests_passed = 0
        self.created_transactions = []

    def run_test(self, name, method, endpoint, expected_status, data=None, files=None, headers=None):
        """Run a single API test"""
        url = f"{self.api_url}/{endpoint}" if endpoint else self.api_url
        request_headers = {}
        if headers:
            request_headers.update(headers)
        
        # Don't set Content-Type for multipart requests, let requests handle it
        if not files and method in ['POST', 'PUT']:
            request_headers['Content-Type'] = 'application/json'

        self.tests_run += 1
        print(f"\n🔍 Testing {name}...")
        print(f"   URL: {url}")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=request_headers)
            elif method == 'POST':
                if files:
                    # For multipart form data, don't set Content-Type header
                    response = requests.post(url, data=data, files=files)
                else:
                    response = requests.post(url, json=data, headers=request_headers)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=request_headers)

            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                print(f"✅ Passed - Status: {response.status_code}")
                try:
                    response_data = response.json()
                    print(f"   Response: {json.dumps(response_data, indent=2)}")
                    return True, response_data
                except:
                    return True, {}
            else:
                print(f"❌ Failed - Expected {expected_status}, got {response.status_code}")
                try:
                    error_data = response.json()
                    print(f"   Error: {json.dumps(error_data, indent=2)}")
                except:
                    print(f"   Error: {response.text}")
                return False, {}

        except Exception as e:
            print(f"❌ Failed - Error: {str(e)}")
            return False, {}

    def test_root_endpoint(self):
        """Test the root API endpoint"""
        return self.run_test("Root API Endpoint", "GET", "", 200)

    def test_deposit_valid(self):
        """Test valid deposit creation"""
        # Create a mock receipt file
        mock_file = io.BytesIO(b"Mock receipt content")
        mock_file.name = "receipt.txt"
        
        data = {
            'name': 'Test Kullanıcı',
            'email': 'test@example.com',
            'phone': '+905551234567',
            'iban': 'TR12345678901234567890123',  # 25 chars - matches backend regex
            'amount': '1000.50',
            'description': 'Test yatırım işlemi'
        }
        
        files = {'receipt': ('receipt.txt', mock_file, 'text/plain')}
        
        success, response = self.run_test(
            "Valid Deposit Creation", 
            "POST", 
            "deposit", 
            200, 
            data=data, 
            files=files
        )
        
        if success and 'transaction_id' in response:
            self.created_transactions.append(response['transaction_id'])
        
        return success

    def test_deposit_invalid_iban(self):
        """Test deposit with invalid IBAN"""
        data = {
            'name': 'Test Kullanıcı',
            'email': 'test2@example.com',
            'phone': '+905551234567',
            'iban': 'INVALID_IBAN',  # Invalid IBAN
            'amount': '1000.50',
            'description': 'Test yatırım işlemi'
        }
        
        return self.run_test(
            "Invalid IBAN Deposit", 
            "POST", 
            "deposit", 
            400, 
            data=data,
            files={}  # Empty files dict to trigger multipart form data
        )

    def test_deposit_negative_amount(self):
        """Test deposit with negative amount"""
        data = {
            'name': 'Test Kullanıcı',
            'email': 'test3@example.com',
            'phone': '+905551234567',
            'iban': 'TR12345678901234567890123',
            'amount': '-100',  # Negative amount
            'description': 'Test yatırım işlemi'
        }
        
        return self.run_test(
            "Negative Amount Deposit", 
            "POST", 
            "deposit", 
            400, 
            data=data,
            files={}  # Empty files dict to trigger multipart form data
        )

    def test_withdraw_valid(self):
        """Test valid withdrawal creation"""
        # First create a user via deposit
        self.test_deposit_valid()
        
        data = {
            'email': 'test@example.com',
            'amount': 500.0,
            'description': 'Test çekim işlemi'
        }
        
        success, response = self.run_test(
            "Valid Withdrawal Creation", 
            "POST", 
            "withdraw", 
            200, 
            data=data
        )
        
        if success and 'transaction_id' in response:
            self.created_transactions.append(response['transaction_id'])
        
        return success

    def test_withdraw_nonexistent_user(self):
        """Test withdrawal for non-existent user"""
        data = {
            'email': 'nonexistent@example.com',
            'amount': 500.0,
            'description': 'Test çekim işlemi'
        }
        
        return self.run_test(
            "Non-existent User Withdrawal", 
            "POST", 
            "withdraw", 
            404, 
            data=data
        )

    def test_withdraw_negative_amount(self):
        """Test withdrawal with negative amount"""
        data = {
            'email': 'test@example.com',
            'amount': -100.0,
            'description': 'Test çekim işlemi'
        }
        
        return self.run_test(
            "Negative Amount Withdrawal", 
            "POST", 
            "withdraw", 
            400, 
            data=data
        )

    def test_get_transactions(self):
        """Test getting all transactions"""
        return self.run_test(
            "Get All Transactions", 
            "GET", 
            "transactions", 
            200
        )

    def test_update_transaction_status_approve(self):
        """Test updating transaction status to approved"""
        if not self.created_transactions:
            print("⚠️  No transactions to update, skipping test")
            return True
        
        transaction_id = self.created_transactions[0]
        data = {'status': 'approved'}
        
        return self.run_test(
            "Update Transaction Status (Approve)", 
            "PUT", 
            f"transactions/{transaction_id}", 
            200, 
            data=data
        )

    def test_update_transaction_status_reject(self):
        """Test updating transaction status to rejected"""
        if len(self.created_transactions) < 2:
            print("⚠️  Not enough transactions to update, skipping test")
            return True
        
        transaction_id = self.created_transactions[1]
        data = {'status': 'rejected'}
        
        return self.run_test(
            "Update Transaction Status (Reject)", 
            "PUT", 
            f"transactions/{transaction_id}", 
            200, 
            data=data
        )

    def test_update_transaction_invalid_status(self):
        """Test updating transaction with invalid status"""
        if not self.created_transactions:
            print("⚠️  No transactions to update, skipping test")
            return True
        
        transaction_id = self.created_transactions[0]
        data = {'status': 'invalid_status'}
        
        return self.run_test(
            "Update Transaction Invalid Status", 
            "PUT", 
            f"transactions/{transaction_id}", 
            400, 
            data=data
        )

    def test_update_nonexistent_transaction(self):
        """Test updating non-existent transaction"""
        data = {'status': 'approved'}
        
        return self.run_test(
            "Update Non-existent Transaction", 
            "PUT", 
            "transactions/nonexistent-id", 
            404, 
            data=data
        )

def main():
    print("🏦 Banking API Test Suite")
    print("=" * 50)
    
    tester = BankingAPITester()
    
    # Run all tests
    test_methods = [
        tester.test_root_endpoint,
        tester.test_deposit_valid,
        tester.test_deposit_invalid_iban,
        tester.test_deposit_negative_amount,
        tester.test_withdraw_valid,
        tester.test_withdraw_nonexistent_user,
        tester.test_withdraw_negative_amount,
        tester.test_get_transactions,
        tester.test_update_transaction_status_approve,
        tester.test_update_transaction_status_reject,
        tester.test_update_transaction_invalid_status,
        tester.test_update_nonexistent_transaction
    ]
    
    for test_method in test_methods:
        try:
            test_method()
        except Exception as e:
            print(f"❌ Test {test_method.__name__} failed with exception: {str(e)}")
    
    # Print final results
    print("\n" + "=" * 50)
    print(f"📊 Test Results: {tester.tests_passed}/{tester.tests_run} tests passed")
    
    if tester.created_transactions:
        print(f"🆔 Created transaction IDs: {tester.created_transactions}")
    
    success_rate = (tester.tests_passed / tester.tests_run) * 100 if tester.tests_run > 0 else 0
    print(f"✨ Success Rate: {success_rate:.1f}%")
    
    return 0 if tester.tests_passed == tester.tests_run else 1

if __name__ == "__main__":
    sys.exit(main())