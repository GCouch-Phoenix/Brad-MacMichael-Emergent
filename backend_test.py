#!/usr/bin/env python3

import requests
import sys
import json
from datetime import datetime

class BradMacMichaelAPITester:
    def __init__(self, base_url="https://town-voice.preview.emergentagent.com"):
        self.base_url = base_url
        self.api_url = f"{base_url}/api"
        self.token = None
        self.tests_run = 0
        self.tests_passed = 0
        self.session = requests.Session()

    def log(self, message, level="INFO"):
        timestamp = datetime.now().strftime("%H:%M:%S")
        print(f"[{timestamp}] {level}: {message}")

    def run_test(self, name, method, endpoint, expected_status, data=None, auth_required=False):
        """Run a single API test"""
        url = f"{self.api_url}/{endpoint.lstrip('/')}"
        headers = {'Content-Type': 'application/json'}
        
        if auth_required and self.token:
            headers['Authorization'] = f'Bearer {self.token}'

        self.tests_run += 1
        self.log(f"Testing {name}...")
        
        try:
            if method == 'GET':
                response = self.session.get(url, headers=headers)
            elif method == 'POST':
                response = self.session.post(url, json=data, headers=headers)
            elif method == 'PUT':
                response = self.session.put(url, json=data, headers=headers)
            elif method == 'DELETE':
                response = self.session.delete(url, headers=headers)

            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                self.log(f"✅ {name} - Status: {response.status_code}", "PASS")
                try:
                    return True, response.json() if response.content else {}
                except:
                    return True, {}
            else:
                self.log(f"❌ {name} - Expected {expected_status}, got {response.status_code}", "FAIL")
                try:
                    error_detail = response.json()
                    self.log(f"   Error: {error_detail}", "ERROR")
                except:
                    self.log(f"   Response: {response.text[:200]}", "ERROR")
                return False, {}

        except Exception as e:
            self.log(f"❌ {name} - Exception: {str(e)}", "FAIL")
            return False, {}

    def test_health_check(self):
        """Test basic API health"""
        return self.run_test("API Health Check", "GET", "/", 200)

    def test_login(self):
        """Test admin login"""
        success, response = self.run_test(
            "Admin Login",
            "POST",
            "/auth/login",
            200,
            data={"email": "admin@example.com", "password": "admin123"}
        )
        if success and 'token' in response:
            self.token = response['token']
            self.log(f"✅ Login successful, token acquired", "PASS")
            return True
        return False

    def test_auth_me(self):
        """Test getting current user info"""
        return self.run_test("Get Current User", "GET", "/auth/me", 200, auth_required=True)

    def test_get_settings(self):
        """Test getting site settings"""
        return self.run_test("Get Site Settings", "GET", "/settings", 200)

    def test_get_blogs(self):
        """Test getting blog posts"""
        success, response = self.run_test("Get Blog Posts", "GET", "/blogs", 200)
        if success:
            blogs = response.get('blogs', [])
            self.log(f"   Found {len(blogs)} blog posts", "INFO")
        return success

    def test_get_events(self):
        """Test getting events"""
        success, response = self.run_test("Get Events", "GET", "/events", 200)
        if success:
            events = response.get('events', [])
            self.log(f"   Found {len(events)} events", "INFO")
        return success

    def test_get_resources(self):
        """Test getting resources"""
        success, response = self.run_test("Get Resources", "GET", "/resources", 200)
        if success:
            resources = response.get('resources', [])
            self.log(f"   Found {len(resources)} resources", "INFO")
        return success

    def test_get_tags(self):
        """Test getting blog tags"""
        success, response = self.run_test("Get Blog Tags", "GET", "/tags", 200)
        if success:
            tags = response.get('tags', [])
            self.log(f"   Available tags: {tags}", "INFO")
        return success

    def test_contact_submission(self):
        """Test contact form submission"""
        contact_data = {
            "name": "Test User",
            "phone": "555-123-4567",
            "message": "This is a test message from the API tester."
        }
        return self.run_test("Submit Contact Form", "POST", "/contacts", 200, data=contact_data)

    def test_admin_stats(self):
        """Test admin dashboard stats"""
        success, response = self.run_test("Get Admin Stats", "GET", "/admin/stats", 200, auth_required=True)
        if success:
            stats = response
            self.log(f"   Stats: {json.dumps(stats, indent=2)}", "INFO")
        return success

    def test_blog_crud(self):
        """Test blog CRUD operations"""
        # Create blog
        blog_data = {
            "title": "Test Blog Post",
            "content": "<p>This is a test blog post created by the API tester.</p>",
            "excerpt": "Test blog post excerpt",
            "tags": ["General"],
            "published": True
        }
        
        success, response = self.run_test("Create Blog Post", "POST", "/blogs", 200, data=blog_data, auth_required=True)
        if not success:
            return False
            
        blog_id = response.get('id')
        if not blog_id:
            self.log("❌ No blog ID returned from create", "FAIL")
            return False

        # Get specific blog
        success, _ = self.run_test(f"Get Blog {blog_id}", "GET", f"/blogs/{blog_id}", 200)
        if not success:
            return False

        # Update blog
        update_data = {
            "title": "Updated Test Blog Post",
            "content": "<p>This is an updated test blog post.</p>",
            "excerpt": "Updated excerpt",
            "tags": ["General", "City Events"],
            "published": True
        }
        success, _ = self.run_test(f"Update Blog {blog_id}", "PUT", f"/blogs/{blog_id}", 200, data=update_data, auth_required=True)
        if not success:
            return False

        # Delete blog
        success, _ = self.run_test(f"Delete Blog {blog_id}", "DELETE", f"/blogs/{blog_id}", 200, auth_required=True)
        return success

    def test_event_crud(self):
        """Test event CRUD operations"""
        # Create event
        event_data = {
            "title": "Test Event",
            "date": "2024-12-31",
            "time": "7:00 PM",
            "location": "Test Location",
            "details": "<p>This is a test event.</p>"
        }
        
        success, response = self.run_test("Create Event", "POST", "/events", 200, data=event_data, auth_required=True)
        if not success:
            return False
            
        event_id = response.get('id')
        if not event_id:
            self.log("❌ No event ID returned from create", "FAIL")
            return False

        # Get specific event
        success, _ = self.run_test(f"Get Event {event_id}", "GET", f"/events/{event_id}", 200)
        if not success:
            return False

        # Update event
        update_data = {
            "title": "Updated Test Event",
            "date": "2024-12-31",
            "time": "8:00 PM",
            "location": "Updated Location",
            "details": "<p>This is an updated test event.</p>"
        }
        success, _ = self.run_test(f"Update Event {event_id}", "PUT", f"/events/{event_id}", 200, data=update_data, auth_required=True)
        if not success:
            return False

        # Delete event
        success, _ = self.run_test(f"Delete Event {event_id}", "DELETE", f"/events/{event_id}", 200, auth_required=True)
        return success

    def test_resource_crud(self):
        """Test resource CRUD operations"""
        # Create resource
        resource_data = {
            "title": "Test Resource",
            "url": "https://example.com",
            "description": "This is a test resource",
            "order": 999
        }
        
        success, response = self.run_test("Create Resource", "POST", "/resources", 200, data=resource_data, auth_required=True)
        if not success:
            return False
            
        resource_id = response.get('id')
        if not resource_id:
            self.log("❌ No resource ID returned from create", "FAIL")
            return False

        # Update resource
        update_data = {
            "title": "Updated Test Resource",
            "url": "https://updated-example.com",
            "description": "This is an updated test resource",
            "order": 1000
        }
        success, _ = self.run_test(f"Update Resource {resource_id}", "PUT", f"/resources/{resource_id}", 200, data=update_data, auth_required=True)
        if not success:
            return False

        # Delete resource
        success, _ = self.run_test(f"Delete Resource {resource_id}", "DELETE", f"/resources/{resource_id}", 200, auth_required=True)
        return success

    def test_unauthorized_access(self):
        """Test that protected endpoints require authentication"""
        self.log("Testing unauthorized access to protected endpoints...")
        
        # Temporarily clear token
        original_token = self.token
        self.token = None
        
        # Test protected endpoints without auth
        protected_tests = [
            ("Admin Stats (No Auth)", "GET", "/admin/stats", 401),
            ("Create Blog (No Auth)", "POST", "/blogs", 401),
            ("Update Settings (No Auth)", "PUT", "/settings", 401),
        ]
        
        all_passed = True
        for name, method, endpoint, expected_status in protected_tests:
            success, _ = self.run_test(name, method, endpoint, expected_status)
            if not success:
                all_passed = False
        
        # Restore token
        self.token = original_token
        return all_passed

    def run_all_tests(self):
        """Run comprehensive API test suite"""
        self.log("🚀 Starting Brad MacMichael Website API Tests", "START")
        self.log(f"Testing against: {self.base_url}")
        
        # Basic connectivity
        if not self.test_health_check():
            self.log("❌ API health check failed - stopping tests", "CRITICAL")
            return False

        # Authentication
        if not self.test_login():
            self.log("❌ Login failed - stopping authenticated tests", "CRITICAL")
            return False

        # Run all tests
        test_methods = [
            self.test_auth_me,
            self.test_get_settings,
            self.test_get_blogs,
            self.test_get_events,
            self.test_get_resources,
            self.test_get_tags,
            self.test_contact_submission,
            self.test_admin_stats,
            self.test_blog_crud,
            self.test_event_crud,
            self.test_resource_crud,
            self.test_unauthorized_access,
        ]

        for test_method in test_methods:
            try:
                test_method()
            except Exception as e:
                self.log(f"❌ Test {test_method.__name__} failed with exception: {e}", "ERROR")

        # Print results
        self.log("=" * 60, "SUMMARY")
        self.log(f"📊 Tests completed: {self.tests_passed}/{self.tests_run}", "SUMMARY")
        
        if self.tests_passed == self.tests_run:
            self.log("🎉 All tests passed!", "SUCCESS")
            return True
        else:
            failed = self.tests_run - self.tests_passed
            self.log(f"⚠️  {failed} test(s) failed", "WARNING")
            return False

def main():
    tester = BradMacMichaelAPITester()
    success = tester.run_all_tests()
    return 0 if success else 1

if __name__ == "__main__":
    sys.exit(main())