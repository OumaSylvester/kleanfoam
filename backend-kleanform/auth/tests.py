import re

from django.contrib.auth.models import User
from django.core import mail
from django.test import TestCase
from rest_framework.test import APIClient

from .models import CustomerProfile


class AuthAndCustomerTests(TestCase):
    """Tests for registration, password reset, and admin customer CRUD."""

    def setUp(self):
        self.client = APIClient()

    def test_customer_can_register_and_profile_is_created(self):
        response = self.client.post(
            '/api/v1/auth/register/',
            {
                'email': 'new@example.com',
                'username': 'new@example.com',
                'full_name': 'New Customer',
                'phone': '0712345678',
                'password': 'a-secure-password-123',
            },
            format='json',
        )
        self.assertEqual(response.status_code, 201)
        user = User.objects.get(email='new@example.com')
        self.assertTrue(user.check_password('a-secure-password-123'))
        profile = CustomerProfile.objects.get(user=user)
        self.assertEqual(profile.phone, '0712345678')
        self.assertFalse(profile.is_admin)

    def test_password_reset_request_and_confirm(self):
        user = User.objects.create_user(
            username='reset@example.com',
            email='reset@example.com',
            password='old-password-123',
            first_name='Reset User',
        )
        CustomerProfile.objects.create(user=user, phone='0700000001')

        response = self.client.post(
            '/api/v1/auth/password-reset/',
            {'email': 'reset@example.com'},
            format='json',
        )
        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(mail.outbox), 1)

        body = mail.outbox[0].body
        uid_match = re.search(r'Reset UID:\s*(\S+)', body)
        token_match = re.search(r'Reset Token:\s*(\S+)', body)
        self.assertIsNotNone(uid_match)
        self.assertIsNotNone(token_match)

        confirm_response = self.client.post(
            '/api/v1/auth/password-reset/confirm/',
            {
                'uid': uid_match.group(1),
                'token': token_match.group(1),
                'new_password': 'BrandNewPassword!99',
                'confirm_password': 'BrandNewPassword!99',
            },
            format='json',
        )
        self.assertEqual(confirm_response.status_code, 200)
        user.refresh_from_db()
        self.assertTrue(user.check_password('BrandNewPassword!99'))

    def test_admin_can_crud_customers_using_is_admin_flag(self):
        admin_user = User.objects.create_user(
            username='admin@example.com',
            email='admin@example.com',
            password='admin-password-123',
            first_name='Site Admin',
        )
        CustomerProfile.objects.create(user=admin_user, is_admin=True)

        regular_user = User.objects.create_user(
            username='user@example.com',
            email='user@example.com',
            password='user-password-123',
            first_name='Regular User',
        )
        CustomerProfile.objects.create(user=regular_user, is_admin=False)

        # Non-admin cannot access customer management endpoint
        self.client.force_authenticate(user=regular_user)
        forbidden = self.client.get('/api/v1/auth/customers/')
        self.assertEqual(forbidden.status_code, 403)

        # Admin can create, update, list, and delete customers
        self.client.force_authenticate(user=admin_user)
        create_resp = self.client.post(
            '/api/v1/auth/customers/',
            {
                'email': 'managed@example.com',
                'full_name': 'Managed Customer',
                'phone': '0799887766',
                'password': 'ManagedPass!234',
                'is_admin': False,
            },
            format='json',
        )
        self.assertEqual(create_resp.status_code, 201)
        customer_id = create_resp.data['id']
        self.assertEqual(create_resp.data['full_name'], 'Managed Customer')

        update_resp = self.client.patch(
            f'/api/v1/auth/customers/{customer_id}/',
            {'phone': '0711223344', 'is_admin': True},
            format='json',
        )
        self.assertEqual(update_resp.status_code, 200)
        self.assertEqual(update_resp.data['phone'], '0711223344')
        self.assertTrue(update_resp.data['is_admin'])

        delete_resp = self.client.delete(
            f'/api/v1/auth/customers/{customer_id}/'
        )
        self.assertEqual(delete_resp.status_code, 204)
        self.assertFalse(User.objects.filter(pk=customer_id).exists())
