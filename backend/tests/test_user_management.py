"""
Test suite for User Management and Auth features
- User CRUD (create, list, update, delete)
- Role-based access control
- Password management (change, forgot, reset)
- Admin reset password for user
"""
import pytest
import requests
import os
import time

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', 'https://town-voice.preview.emergentagent.com').rstrip('/')

# Test credentials from environment (avoid hardcoding secrets)
ADMIN_EMAIL = os.environ.get("TEST_ADMIN_EMAIL", "admin@example.com")
ADMIN_PASSWORD = os.environ.get("TEST_ADMIN_PASSWORD", "admin123")

class TestAuthEndpoints:
    """Test authentication endpoints"""
    
    def test_api_health(self):
        """Test API is running"""
        response = requests.get(f"{BASE_URL}/api/")
        assert response.status_code == 200
        data = response.json()
        assert data["status"] == "ok"
        print("✓ API health check passed")
    
    def test_admin_login_success(self):
        """Test admin login with correct credentials"""
        session = requests.Session()
        response = session.post(f"{BASE_URL}/api/auth/login", json={
            "email": ADMIN_EMAIL,
            "password": ADMIN_PASSWORD
        })
        assert response.status_code == 200
        data = response.json()
        assert "token" in data
        assert data["email"] == ADMIN_EMAIL
        assert data["role"] == "admin"
        print(f"✓ Admin login successful - role: {data['role']}")
        return session
    
    def test_admin_login_invalid_credentials(self):
        """Test login with wrong password"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": ADMIN_EMAIL,
            "password": "wrongpassword"
        })
        assert response.status_code == 401
        print("✓ Invalid credentials rejected correctly")
    
    def test_get_current_user(self):
        """Test getting current user info"""
        session = requests.Session()
        session.post(f"{BASE_URL}/api/auth/login", json={
            "email": ADMIN_EMAIL,
            "password": ADMIN_PASSWORD
        })
        response = session.get(f"{BASE_URL}/api/auth/me")
        assert response.status_code == 200
        data = response.json()
        assert data["email"] == ADMIN_EMAIL
        assert data["role"] == "admin"
        print(f"✓ Get current user - email: {data['email']}, role: {data['role']}")
    
    def test_logout(self):
        """Test logout endpoint"""
        session = requests.Session()
        session.post(f"{BASE_URL}/api/auth/login", json={
            "email": ADMIN_EMAIL,
            "password": ADMIN_PASSWORD
        })
        response = session.post(f"{BASE_URL}/api/auth/logout")
        assert response.status_code == 200
        # After logout, /auth/me should fail
        response = session.get(f"{BASE_URL}/api/auth/me")
        assert response.status_code == 401
        print("✓ Logout successful")


class TestUserManagement:
    """Test user management endpoints (Admin only)"""
    
    @pytest.fixture
    def admin_session(self):
        """Get authenticated admin session"""
        session = requests.Session()
        response = session.post(f"{BASE_URL}/api/auth/login", json={
            "email": ADMIN_EMAIL,
            "password": ADMIN_PASSWORD
        })
        assert response.status_code == 200
        return session
    
    def test_list_users(self, admin_session):
        """Test listing all users"""
        response = admin_session.get(f"{BASE_URL}/api/users")
        assert response.status_code == 200
        data = response.json()
        assert "users" in data
        assert len(data["users"]) >= 1  # At least admin exists
        print(f"✓ List users - found {len(data['users'])} users")
    
    def test_list_users_unauthorized(self):
        """Test listing users without auth"""
        response = requests.get(f"{BASE_URL}/api/users")
        assert response.status_code == 401
        print("✓ List users unauthorized correctly rejected")
    
    def test_create_editor_user(self, admin_session):
        """Test creating an editor user"""
        test_email = f"TEST_editor_{int(time.time())}@example.com"
        response = admin_session.post(f"{BASE_URL}/api/users", json={
            "email": test_email,
            "password": "editor123",
            "name": "Test Editor",
            "role": "editor"
        })
        assert response.status_code == 200
        data = response.json()
        assert data["email"] == test_email.lower()
        assert data["role"] == "editor"
        assert "id" in data
        print(f"✓ Created editor user: {data['email']}")
        return data["id"]
    
    def test_create_viewer_user(self, admin_session):
        """Test creating a viewer user"""
        test_email = f"TEST_viewer_{int(time.time())}@example.com"
        response = admin_session.post(f"{BASE_URL}/api/users", json={
            "email": test_email,
            "password": "viewer123",
            "name": "Test Viewer",
            "role": "viewer"
        })
        assert response.status_code == 200
        data = response.json()
        assert data["email"] == test_email.lower()
        assert data["role"] == "viewer"
        print(f"✓ Created viewer user: {data['email']}")
        return data["id"]
    
    def test_create_user_duplicate_email(self, admin_session):
        """Test creating user with duplicate email"""
        response = admin_session.post(f"{BASE_URL}/api/users", json={
            "email": ADMIN_EMAIL,
            "password": "test123",
            "name": "Duplicate",
            "role": "viewer"
        })
        assert response.status_code == 400
        assert "already exists" in response.json()["detail"].lower()
        print("✓ Duplicate email rejected correctly")
    
    def test_create_user_invalid_role(self, admin_session):
        """Test creating user with invalid role"""
        response = admin_session.post(f"{BASE_URL}/api/users", json={
            "email": "invalid@example.com",
            "password": "test123",
            "name": "Invalid Role",
            "role": "superadmin"
        })
        assert response.status_code == 400
        print("✓ Invalid role rejected correctly")
    
    def test_create_user_short_password(self, admin_session):
        """Test creating user with short password"""
        response = admin_session.post(f"{BASE_URL}/api/users", json={
            "email": "short@example.com",
            "password": "123",
            "name": "Short Password",
            "role": "viewer"
        })
        assert response.status_code == 400
        assert "6 characters" in response.json()["detail"]
        print("✓ Short password rejected correctly")
    
    def test_update_user(self, admin_session):
        """Test updating a user"""
        # First create a user
        test_email = f"TEST_update_{int(time.time())}@example.com"
        create_response = admin_session.post(f"{BASE_URL}/api/users", json={
            "email": test_email,
            "password": "test123",
            "name": "Original Name",
            "role": "viewer"
        })
        user_id = create_response.json()["id"]
        
        # Update the user
        response = admin_session.put(f"{BASE_URL}/api/users/{user_id}", json={
            "name": "Updated Name",
            "role": "editor"
        })
        assert response.status_code == 200
        data = response.json()
        assert data["name"] == "Updated Name"
        assert data["role"] == "editor"
        print(f"✓ Updated user: name={data['name']}, role={data['role']}")
        
        # Cleanup
        admin_session.delete(f"{BASE_URL}/api/users/{user_id}")
    
    def test_delete_user(self, admin_session):
        """Test deleting a user"""
        # First create a user
        test_email = f"TEST_delete_{int(time.time())}@example.com"
        create_response = admin_session.post(f"{BASE_URL}/api/users", json={
            "email": test_email,
            "password": "test123",
            "name": "To Delete",
            "role": "viewer"
        })
        user_id = create_response.json()["id"]
        
        # Delete the user
        response = admin_session.delete(f"{BASE_URL}/api/users/{user_id}")
        assert response.status_code == 200
        
        # Verify user is deleted
        list_response = admin_session.get(f"{BASE_URL}/api/users")
        users = list_response.json()["users"]
        user_ids = [u["_id"] for u in users]
        assert user_id not in user_ids
        print("✓ User deleted successfully")
    
    def test_cannot_delete_last_admin(self, admin_session):
        """Test that the last admin cannot be deleted"""
        # Get admin user ID
        list_response = admin_session.get(f"{BASE_URL}/api/users")
        users = list_response.json()["users"]
        admin_users = [u for u in users if u["role"] == "admin"]
        
        if len(admin_users) == 1:
            admin_id = admin_users[0]["_id"]
            response = admin_session.delete(f"{BASE_URL}/api/users/{admin_id}")
            # Should fail - either 400 (cannot delete yourself) or 400 (last admin)
            assert response.status_code == 400
            print("✓ Cannot delete last admin - correctly rejected")
        else:
            print("⚠ Multiple admins exist, skipping last admin test")
    
    def test_admin_reset_user_password(self, admin_session):
        """Test admin resetting another user's password"""
        # Create a user
        test_email = f"TEST_resetpw_{int(time.time())}@example.com"
        create_response = admin_session.post(f"{BASE_URL}/api/users", json={
            "email": test_email,
            "password": "oldpassword",
            "name": "Reset Test",
            "role": "viewer"
        })
        user_id = create_response.json()["id"]
        
        # Reset password
        response = admin_session.post(f"{BASE_URL}/api/users/{user_id}/reset-password", json={
            "password": "newpassword123"
        })
        assert response.status_code == 200
        
        # Verify new password works
        new_session = requests.Session()
        login_response = new_session.post(f"{BASE_URL}/api/auth/login", json={
            "email": test_email,
            "password": "newpassword123"
        })
        assert login_response.status_code == 200
        print("✓ Admin reset password successful")
        
        # Cleanup
        admin_session.delete(f"{BASE_URL}/api/users/{user_id}")


class TestRoleBasedAccess:
    """Test role-based access control"""
    
    @pytest.fixture
    def admin_session(self):
        """Get authenticated admin session"""
        session = requests.Session()
        session.post(f"{BASE_URL}/api/auth/login", json={
            "email": ADMIN_EMAIL,
            "password": ADMIN_PASSWORD
        })
        return session
    
    def test_editor_cannot_access_users(self, admin_session):
        """Test that editor cannot access user management"""
        # Create editor user
        test_email = f"TEST_editor_rbac_{int(time.time())}@example.com"
        admin_session.post(f"{BASE_URL}/api/users", json={
            "email": test_email,
            "password": "editor123",
            "name": "RBAC Editor",
            "role": "editor"
        })
        
        # Login as editor
        editor_session = requests.Session()
        editor_session.post(f"{BASE_URL}/api/auth/login", json={
            "email": test_email,
            "password": "editor123"
        })
        
        # Try to access users endpoint
        response = editor_session.get(f"{BASE_URL}/api/users")
        assert response.status_code == 403
        print("✓ Editor cannot access user management")
        
        # Cleanup
        users = admin_session.get(f"{BASE_URL}/api/users").json()["users"]
        for u in users:
            if u["email"] == test_email.lower():
                admin_session.delete(f"{BASE_URL}/api/users/{u['_id']}")
    
    def test_editor_can_create_blog(self, admin_session):
        """Test that editor can create blog posts"""
        # Create editor user
        test_email = f"TEST_editor_blog_{int(time.time())}@example.com"
        admin_session.post(f"{BASE_URL}/api/users", json={
            "email": test_email,
            "password": "editor123",
            "name": "Blog Editor",
            "role": "editor"
        })
        
        # Login as editor
        editor_session = requests.Session()
        editor_session.post(f"{BASE_URL}/api/auth/login", json={
            "email": test_email,
            "password": "editor123"
        })
        
        # Create a blog post
        response = editor_session.post(f"{BASE_URL}/api/blogs", json={
            "title": "TEST Editor Blog Post",
            "content": "Test content from editor",
            "published": True
        })
        assert response.status_code == 200
        blog_id = response.json()["id"]
        print("✓ Editor can create blog posts")
        
        # Cleanup
        editor_session.delete(f"{BASE_URL}/api/blogs/{blog_id}")
        users = admin_session.get(f"{BASE_URL}/api/users").json()["users"]
        for u in users:
            if u["email"] == test_email.lower():
                admin_session.delete(f"{BASE_URL}/api/users/{u['_id']}")
    
    def test_viewer_cannot_create_blog(self, admin_session):
        """Test that viewer cannot create blog posts"""
        # Create viewer user
        test_email = f"TEST_viewer_blog_{int(time.time())}@example.com"
        admin_session.post(f"{BASE_URL}/api/users", json={
            "email": test_email,
            "password": "viewer123",
            "name": "Blog Viewer",
            "role": "viewer"
        })
        
        # Login as viewer
        viewer_session = requests.Session()
        viewer_session.post(f"{BASE_URL}/api/auth/login", json={
            "email": test_email,
            "password": "viewer123"
        })
        
        # Try to create a blog post
        response = viewer_session.post(f"{BASE_URL}/api/blogs", json={
            "title": "TEST Viewer Blog Post",
            "content": "Test content from viewer",
            "published": True
        })
        assert response.status_code == 403
        print("✓ Viewer cannot create blog posts")
        
        # Cleanup
        users = admin_session.get(f"{BASE_URL}/api/users").json()["users"]
        for u in users:
            if u["email"] == test_email.lower():
                admin_session.delete(f"{BASE_URL}/api/users/{u['_id']}")
    
    def test_viewer_can_read_blogs(self, admin_session):
        """Test that viewer can read blog posts"""
        # Create viewer user
        test_email = f"TEST_viewer_read_{int(time.time())}@example.com"
        admin_session.post(f"{BASE_URL}/api/users", json={
            "email": test_email,
            "password": "viewer123",
            "name": "Read Viewer",
            "role": "viewer"
        })
        
        # Login as viewer
        viewer_session = requests.Session()
        viewer_session.post(f"{BASE_URL}/api/auth/login", json={
            "email": test_email,
            "password": "viewer123"
        })
        
        # Read blogs (public endpoint)
        response = viewer_session.get(f"{BASE_URL}/api/blogs")
        assert response.status_code == 200
        print("✓ Viewer can read blog posts")
        
        # Cleanup
        users = admin_session.get(f"{BASE_URL}/api/users").json()["users"]
        for u in users:
            if u["email"] == test_email.lower():
                admin_session.delete(f"{BASE_URL}/api/users/{u['_id']}")


class TestPasswordManagement:
    """Test password management features"""
    
    @pytest.fixture
    def admin_session(self):
        """Get authenticated admin session"""
        session = requests.Session()
        session.post(f"{BASE_URL}/api/auth/login", json={
            "email": ADMIN_EMAIL,
            "password": ADMIN_PASSWORD
        })
        return session
    
    def test_change_password(self, admin_session):
        """Test changing own password"""
        # Create a test user
        test_email = f"TEST_changepw_{int(time.time())}@example.com"
        admin_session.post(f"{BASE_URL}/api/users", json={
            "email": test_email,
            "password": "oldpass123",
            "name": "Change PW Test",
            "role": "viewer"
        })
        
        # Login as test user
        user_session = requests.Session()
        user_session.post(f"{BASE_URL}/api/auth/login", json={
            "email": test_email,
            "password": "oldpass123"
        })
        
        # Change password
        response = user_session.put(f"{BASE_URL}/api/auth/change-password", json={
            "current_password": "oldpass123",
            "new_password": "newpass123"
        })
        assert response.status_code == 200
        
        # Verify new password works
        new_session = requests.Session()
        login_response = new_session.post(f"{BASE_URL}/api/auth/login", json={
            "email": test_email,
            "password": "newpass123"
        })
        assert login_response.status_code == 200
        print("✓ Change password successful")
        
        # Cleanup
        users = admin_session.get(f"{BASE_URL}/api/users").json()["users"]
        for u in users:
            if u["email"] == test_email.lower():
                admin_session.delete(f"{BASE_URL}/api/users/{u['_id']}")
    
    def test_change_password_wrong_current(self, admin_session):
        """Test changing password with wrong current password"""
        # Create a test user
        test_email = f"TEST_wrongpw_{int(time.time())}@example.com"
        admin_session.post(f"{BASE_URL}/api/users", json={
            "email": test_email,
            "password": "correct123",
            "name": "Wrong PW Test",
            "role": "viewer"
        })
        
        # Login as test user
        user_session = requests.Session()
        user_session.post(f"{BASE_URL}/api/auth/login", json={
            "email": test_email,
            "password": "correct123"
        })
        
        # Try to change password with wrong current
        response = user_session.put(f"{BASE_URL}/api/auth/change-password", json={
            "current_password": "wrongcurrent",
            "new_password": "newpass123"
        })
        assert response.status_code == 400
        print("✓ Wrong current password rejected")
        
        # Cleanup
        users = admin_session.get(f"{BASE_URL}/api/users").json()["users"]
        for u in users:
            if u["email"] == test_email.lower():
                admin_session.delete(f"{BASE_URL}/api/users/{u['_id']}")
    
    def test_forgot_password_flow(self, admin_session):
        """Test forgot password request"""
        # Request password reset
        response = requests.post(f"{BASE_URL}/api/auth/forgot-password", json={
            "email": ADMIN_EMAIL
        })
        assert response.status_code == 200
        assert "reset request" in response.json()["message"].lower() or "administrator" in response.json()["message"].lower()
        print("✓ Forgot password request successful")
        
        # Check reset requests (admin only)
        response = admin_session.get(f"{BASE_URL}/api/auth/reset-requests")
        assert response.status_code == 200
        print(f"✓ Reset requests endpoint accessible - found {len(response.json()['requests'])} pending requests")
    
    def test_reset_password_invalid_token(self):
        """Test reset password with invalid token"""
        response = requests.post(f"{BASE_URL}/api/auth/reset-password", json={
            "token": "invalid_token_12345",
            "new_password": "newpass123"
        })
        assert response.status_code == 400
        print("✓ Invalid reset token rejected")


class TestExistingCRUDRegression:
    """Regression tests for existing CRUD endpoints with role decorators"""
    
    @pytest.fixture
    def admin_session(self):
        """Get authenticated admin session"""
        session = requests.Session()
        session.post(f"{BASE_URL}/api/auth/login", json={
            "email": ADMIN_EMAIL,
            "password": ADMIN_PASSWORD
        })
        return session
    
    def test_blogs_crud(self, admin_session):
        """Test blog CRUD still works"""
        # Create
        response = admin_session.post(f"{BASE_URL}/api/blogs", json={
            "title": "TEST Regression Blog",
            "content": "Test content",
            "published": True
        })
        assert response.status_code == 200
        blog_id = response.json()["id"]
        
        # Read
        response = admin_session.get(f"{BASE_URL}/api/blogs/{blog_id}")
        assert response.status_code == 200
        
        # Update
        response = admin_session.put(f"{BASE_URL}/api/blogs/{blog_id}", json={
            "title": "TEST Updated Blog",
            "content": "Updated content",
            "published": True
        })
        assert response.status_code == 200
        
        # Delete
        response = admin_session.delete(f"{BASE_URL}/api/blogs/{blog_id}")
        assert response.status_code == 200
        print("✓ Blog CRUD regression passed")
    
    def test_events_crud(self, admin_session):
        """Test event CRUD still works"""
        # Create
        response = admin_session.post(f"{BASE_URL}/api/events", json={
            "title": "TEST Regression Event",
            "date": "2026-02-01",
            "time": "10:00 AM",
            "location": "Test Location"
        })
        assert response.status_code == 200
        event_id = response.json()["id"]
        
        # Read
        response = admin_session.get(f"{BASE_URL}/api/events/{event_id}")
        assert response.status_code == 200
        
        # Update
        response = admin_session.put(f"{BASE_URL}/api/events/{event_id}", json={
            "title": "TEST Updated Event",
            "date": "2026-02-02",
            "time": "11:00 AM",
            "location": "Updated Location"
        })
        assert response.status_code == 200
        
        # Delete
        response = admin_session.delete(f"{BASE_URL}/api/events/{event_id}")
        assert response.status_code == 200
        print("✓ Event CRUD regression passed")
    
    def test_resources_crud(self, admin_session):
        """Test resource CRUD still works"""
        # Create
        response = admin_session.post(f"{BASE_URL}/api/resources", json={
            "title": "TEST Regression Resource",
            "url": "https://example.com",
            "description": "Test description"
        })
        assert response.status_code == 200
        resource_id = response.json()["id"]
        
        # Read (list)
        response = admin_session.get(f"{BASE_URL}/api/resources")
        assert response.status_code == 200
        
        # Update
        response = admin_session.put(f"{BASE_URL}/api/resources/{resource_id}", json={
            "title": "TEST Updated Resource",
            "url": "https://updated.com",
            "description": "Updated description"
        })
        assert response.status_code == 200
        
        # Delete
        response = admin_session.delete(f"{BASE_URL}/api/resources/{resource_id}")
        assert response.status_code == 200
        print("✓ Resource CRUD regression passed")
    
    def test_galleries_crud(self, admin_session):
        """Test gallery CRUD still works"""
        # Create
        response = admin_session.post(f"{BASE_URL}/api/galleries", json={
            "title": "TEST Regression Gallery",
            "date": "2026-01-01",
            "description": "Test gallery"
        })
        assert response.status_code == 200
        gallery_id = response.json()["id"]
        
        # Read
        response = admin_session.get(f"{BASE_URL}/api/galleries/{gallery_id}")
        assert response.status_code == 200
        
        # Update
        response = admin_session.put(f"{BASE_URL}/api/galleries/{gallery_id}", json={
            "title": "TEST Updated Gallery",
            "date": "2026-01-02",
            "description": "Updated gallery"
        })
        assert response.status_code == 200
        
        # Delete
        response = admin_session.delete(f"{BASE_URL}/api/galleries/{gallery_id}")
        assert response.status_code == 200
        print("✓ Gallery CRUD regression passed")


# Cleanup fixture to remove test users after all tests
@pytest.fixture(scope="session", autouse=True)
def cleanup_test_users():
    """Cleanup TEST_ prefixed users after all tests"""
    yield
    session = requests.Session()
    session.post(f"{BASE_URL}/api/auth/login", json={
        "email": ADMIN_EMAIL,
        "password": ADMIN_PASSWORD
    })
    try:
        users = session.get(f"{BASE_URL}/api/users").json().get("users", [])
        for u in users:
            if u["email"].startswith("test_"):
                session.delete(f"{BASE_URL}/api/users/{u['_id']}")
                print(f"Cleaned up test user: {u['email']}")
    except:
        pass


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
