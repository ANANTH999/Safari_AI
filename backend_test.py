import requests
import sys
import json
from datetime import datetime

class ChatExportAPITester:
    def __init__(self, base_url="http://localhost:8001"):
        self.base_url = base_url
        self.tests_run = 0
        self.tests_passed = 0
        self.export_ids = []  # Track created exports for cleanup

    def run_test(self, name, method, endpoint, expected_status, data=None, headers=None):
        """Run a single API test"""
        url = f"{self.base_url}/{endpoint}"
        if headers is None:
            headers = {'Content-Type': 'application/json'}

        self.tests_run += 1
        print(f"\n🔍 Testing {name}...")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=headers)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=headers)
            elif method == 'DELETE':
                response = requests.delete(url, headers=headers)

            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                print(f"✅ Passed - Status: {response.status_code}")
                try:
                    return True, response.json()
                except:
                    return True, response.text
            else:
                print(f"❌ Failed - Expected {expected_status}, got {response.status_code}")
                try:
                    print(f"Response: {response.json()}")
                except:
                    print(f"Response: {response.text}")

            return False, {}

        except Exception as e:
            print(f"❌ Failed - Error: {str(e)}")
            return False, {}

    def test_root_endpoint(self):
        """Test root endpoint"""
        return self.run_test("Root Endpoint", "GET", "", 200)

    def test_parse_html_chatgpt(self):
        """Test HTML parsing for ChatGPT"""
        sample_html = '''
        <div data-message-author-role="user">
          <div class="markdown">Can you help me with a Python sorting algorithm?</div>
        </div>
        <div data-message-author-role="assistant">
          <div class="markdown">Sure! Here's a bubble sort implementation:
            <pre><code class="language-python">
def bubble_sort(arr):
    n = len(arr)
    for i in range(n):
        for j in range(0, n-i-1):
            if arr[j] > arr[j+1]:
                arr[j], arr[j+1] = arr[j+1], arr[j]
    return arr

# Example usage
numbers = [64, 34, 25, 12, 22, 11, 90]
sorted_numbers = bubble_sort(numbers)
print(sorted_numbers)
            </code></pre>
          </div>
        </div>
        '''
        
        data = {
            "html_content": sample_html,
            "source": "chatgpt"
        }
        
        success, response = self.run_test(
            "Parse ChatGPT HTML",
            "POST",
            "api/parse-html",
            200,
            data=data
        )
        
        if success and isinstance(response, list) and len(response) > 0:
            print(f"   📝 Parsed {len(response)} messages")
            for i, msg in enumerate(response):
                print(f"   Message {i+1}: {msg.get('role', 'unknown')} - {len(msg.get('content', ''))} chars")
            return True, response
        
        return False, []

    def test_parse_html_claude(self):
        """Test HTML parsing for Claude"""
        sample_html = '''
        <div class="Human">
          <div>What's the weather like today?</div>
        </div>
        <div class="Assistant">
          <div>I don't have access to real-time weather data, but I can help you find weather information through various sources.</div>
        </div>
        '''
        
        data = {
            "html_content": sample_html,
            "source": "claude"
        }
        
        success, response = self.run_test(
            "Parse Claude HTML",
            "POST",
            "api/parse-html",
            200,
            data=data
        )
        
        if success and isinstance(response, list) and len(response) > 0:
            print(f"   📝 Parsed {len(response)} messages")
            return True, response
        
        return False, []

    def test_export_chat_pdf(self, messages):
        """Test chat export to PDF"""
        if not messages:
            print("⚠️  Skipping PDF export test - no messages available")
            return False, None
            
        data = {
            "messages": messages,
            "title": "Test Chat Export PDF",
            "source": "chatgpt",
            "format": "pdf"
        }
        
        success, response = self.run_test(
            "Export Chat to PDF",
            "POST",
            "api/export-chat",
            200,
            data=data
        )
        
        if success and response.get('export_id'):
            export_id = response['export_id']
            self.export_ids.append(export_id)
            print(f"   📄 Created PDF export with ID: {export_id}")
            return True, export_id
        
        return False, None

    def test_export_chat_markdown(self, messages):
        """Test chat export to Markdown"""
        if not messages:
            print("⚠️  Skipping Markdown export test - no messages available")
            return False, None
            
        data = {
            "messages": messages,
            "title": "Test Chat Export Markdown",
            "source": "chatgpt",
            "format": "markdown"
        }
        
        success, response = self.run_test(
            "Export Chat to Markdown",
            "POST",
            "api/export-chat",
            200,
            data=data
        )
        
        if success and response.get('export_id'):
            export_id = response['export_id']
            self.export_ids.append(export_id)
            print(f"   📝 Created Markdown export with ID: {export_id}")
            return True, export_id
        
        return False, None

    def test_list_exports(self):
        """Test listing all exports"""
        success, response = self.run_test(
            "List All Exports",
            "GET",
            "api/exports",
            200
        )
        
        if success and isinstance(response, list):
            print(f"   📋 Found {len(response)} exports")
            return True, response
        
        return False, []

    def test_download_file(self, export_id):
        """Test file download"""
        if not export_id:
            print("⚠️  Skipping download test - no export ID available")
            return False
            
        success, response = self.run_test(
            f"Download Export {export_id}",
            "GET",
            f"api/download/{export_id}",
            200
        )
        
        return success

    def test_delete_export(self, export_id):
        """Test export deletion"""
        if not export_id:
            print("⚠️  Skipping delete test - no export ID available")
            return False
            
        success, response = self.run_test(
            f"Delete Export {export_id}",
            "DELETE",
            f"api/exports/{export_id}",
            200
        )
        
        return success

    def test_error_handling(self):
        """Test error handling with invalid data"""
        print("\n🔍 Testing Error Handling...")
        
        # Test invalid HTML parsing
        invalid_data = {"html_content": "", "source": "invalid_source"}
        self.run_test(
            "Parse HTML - Invalid Source",
            "POST",
            "api/parse-html",
            500,  # Expecting error
            data=invalid_data
        )
        
        # Test invalid export format
        invalid_export = {
            "messages": [{"role": "user", "content": "test"}],
            "title": "Test",
            "source": "chatgpt",
            "format": "invalid_format"
        }
        self.run_test(
            "Export Chat - Invalid Format",
            "POST",
            "api/export-chat",
            400,  # Expecting bad request
            data=invalid_export
        )
        
        # Test download non-existent file
        self.run_test(
            "Download Non-existent File",
            "GET",
            "api/download/non-existent-id",
            404,  # Expecting not found
        )

    def cleanup_exports(self):
        """Clean up created exports"""
        print(f"\n🧹 Cleaning up {len(self.export_ids)} test exports...")
        for export_id in self.export_ids:
            self.test_delete_export(export_id)

def main():
    # Setup
    tester = ChatExportAPITester("http://localhost:8001")
    
    print("🚀 Starting Chat Export API Tests")
    print("=" * 50)
    
    # Test basic connectivity
    success, _ = tester.test_root_endpoint()
    if not success:
        print("❌ Cannot connect to API server. Make sure it's running on http://localhost:8001")
        return 1
    
    # Test HTML parsing
    chatgpt_success, chatgpt_messages = tester.test_parse_html_chatgpt()
    claude_success, claude_messages = tester.test_parse_html_claude()
    
    # Test exports (use ChatGPT messages if available)
    messages_to_use = chatgpt_messages if chatgpt_messages else claude_messages
    
    pdf_success, pdf_export_id = tester.test_export_chat_pdf(messages_to_use)
    md_success, md_export_id = tester.test_export_chat_markdown(messages_to_use)
    
    # Test listing exports
    tester.test_list_exports()
    
    # Test downloads
    if pdf_export_id:
        tester.test_download_file(pdf_export_id)
    if md_export_id:
        tester.test_download_file(md_export_id)
    
    # Test error handling
    tester.test_error_handling()
    
    # Cleanup
    tester.cleanup_exports()
    
    # Print results
    print("\n" + "=" * 50)
    print(f"📊 Tests completed: {tester.tests_passed}/{tester.tests_run} passed")
    
    if tester.tests_passed == tester.tests_run:
        print("🎉 All tests passed!")
        return 0
    else:
        print(f"⚠️  {tester.tests_run - tester.tests_passed} tests failed")
        return 1

if __name__ == "__main__":
    sys.exit(main())