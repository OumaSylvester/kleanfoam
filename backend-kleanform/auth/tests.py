from django.test import TestCase
from rest_framework.test import APIClient
from django.contrib.auth.models import User
from .models import CustomerProfile

class RegistrationTests(TestCase):
    def test_customer_can_register_and_profile_is_created(self):
        response=APIClient().post('/api/v1/auth/register/',{
            'email':'new@example.com','username':'new@example.com','full_name':'New Customer',
            'phone':'0712345678','password':'a-secure-password-123'
        },format='json')
        self.assertEqual(response.status_code,201)
        user=User.objects.get(email='new@example.com')
        self.assertTrue(user.check_password('a-secure-password-123'))
        self.assertEqual(CustomerProfile.objects.get(user=user).phone,'0712345678')
