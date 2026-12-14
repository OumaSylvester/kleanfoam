import re

from django.contrib.auth.models import User
from django.core import mail
from django.test import TestCase
from rest_framework.test import APIClient

from auth.permissions import ADMIN_GROUP_NAME, sync_user_role
from .models import CustomerProfile, Notification, SystemConfig, create_notification


class AuthAndCustomerTests(TestCase):
    """Tests for registration, role security, password reset, and customer CRUD."""

    def setUp(self):
        self.client = APIClient()

    def test_customer_can_register_and_role_cannot_be_escalated(self):
        response = self.client.post(
            '/api/v1/auth/register/',
            {
                'email': 'new@example.com',
                'username': 'new@example.com',
                'full_name': 'New Customer',
                'phone': '0712345678',
                'address': 'Westlands, Nairobi',
                'password': 'a-secure-password-123',
                'is_admin': True,
                'role': 'admin',
            },
            format='json',
        )
        self.assertEqual(response.status_code, 201)
        user = User.objects.get(email='new@example.com')
        self.assertTrue(user.check_password('a-secure-password-123'))
        self.assertFalse(user.is_staff)
        profile = CustomerProfile.objects.get(user=user)
        self.assertEqual(profile.phone, '0712345678')
        self.assertEqual(profile.role, CustomerProfile.ROLE_CUSTOMER)
        self.assertFalse(profile.is_admin)

        # Customer cannot self-escalate via /auth/me/
        self.client.force_authenticate(user=user)
        me_patch = self.client.patch(
            '/api/v1/auth/me/',
            {'role': 'admin', 'is_admin': True, 'phone': '0799000111'},
            format='json',
        )
        self.assertEqual(me_patch.status_code, 200)
        self.assertFalse(me_patch.data['is_admin'])
        self.assertEqual(me_patch.data['role'], 'customer')
        self.assertEqual(me_patch.data['phone'], '0799000111')

    def test_login_returns_role_and_user_payload(self):
        admin_user = User.objects.create_user(
            username='admin@example.com',
            email='admin@example.com',
            password='StrongPassword!23',
            first_name='Site Admin',
        )
        sync_user_role(admin_user, CustomerProfile.ROLE_ADMIN)

        response = self.client.post(
            '/api/v1/auth/token/',
            {'username': 'ADMIN@EXAMPLE.COM', 'password': 'StrongPassword!23'},
            format='json',
        )
        self.assertEqual(response.status_code, 200)
        self.assertIn('access', response.data)
        self.assertTrue(response.data['user']['is_admin'])
        self.assertEqual(response.data['user']['role'], 'admin')
        self.assertTrue(
            admin_user.groups.filter(name=ADMIN_GROUP_NAME).exists()
        )

    def test_password_reset_request_and_confirm(self):
        user = User.objects.create_user(
            username='reset@example.com',
            email='reset@example.com',
            password='old-password-123',
            first_name='Reset User',
        )
        sync_user_role(user, CustomerProfile.ROLE_CUSTOMER)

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

    def test_admin_can_crud_customers(self):
        admin_user = User.objects.create_user(
            username='admin@example.com',
            email='admin@example.com',
            password='admin-password-123',
            first_name='Site Admin',
        )
        sync_user_role(admin_user, CustomerProfile.ROLE_ADMIN)

        regular_user = User.objects.create_user(
            username='user@example.com',
            email='user@example.com',
            password='user-password-123',
            first_name='Regular User',
        )
        sync_user_role(regular_user, CustomerProfile.ROLE_CUSTOMER)

        self.client.force_authenticate(user=regular_user)
        forbidden = self.client.get('/api/v1/auth/customers/')
        self.assertEqual(forbidden.status_code, 403)

        self.client.force_authenticate(user=admin_user)
        create_resp = self.client.post(
            '/api/v1/auth/customers/',
            {
                'email': 'managed@example.com',
                'full_name': 'Managed Customer',
                'phone': '0799887766',
                'password': 'ManagedPass!234',
                'role': 'customer',
            },
            format='json',
        )
        self.assertEqual(create_resp.status_code, 201)
        customer_id = create_resp.data['id']
        self.assertFalse(create_resp.data['is_admin'])

        update_resp = self.client.patch(
            f'/api/v1/auth/customers/{customer_id}/',
            {'phone': '0711223344', 'role': 'admin'},
            format='json',
        )
        self.assertEqual(update_resp.status_code, 200)
        self.assertEqual(update_resp.data['phone'], '0711223344')
        self.assertTrue(update_resp.data['is_admin'])
        self.assertEqual(update_resp.data['role'], 'admin')

        delete_resp = self.client.delete(
            f'/api/v1/auth/customers/{customer_id}/'
        )
        self.assertEqual(delete_resp.status_code, 204)
        self.assertFalse(User.objects.filter(pk=customer_id).exists())

    def test_system_config_defaults_and_notifications(self):
        defaults_resp = self.client.get('/api/v1/auth/configs/defaults/')
        self.assertEqual(defaults_resp.status_code, 200)
        self.assertEqual(defaults_resp.data['paybill'], '247247')
        self.assertEqual(defaults_resp.data['acc'], '312536')
        self.assertEqual(defaults_resp.data['whatsapp_number'], '+254739870214')
        self.assertEqual(defaults_resp.data['tel_number'], '0739870214')

        admin_user = User.objects.create_user(
            username='admin2@example.com',
            email='admin2@example.com',
            password='AdminPassword!23',
        )
        sync_user_role(admin_user, CustomerProfile.ROLE_ADMIN)
        self.client.force_authenticate(user=admin_user)

        create_cfg = self.client.post(
            '/api/v1/auth/configs/',
            {'name': 'Paybill', 'value': '555666', 'is_default': True},
            format='json',
        )
        self.assertEqual(create_cfg.status_code, 201)
        self.assertEqual(
            SystemConfig.objects.filter(name='Paybill', is_default=True).count(),
            1,
        )
        defaults_after = self.client.get('/api/v1/auth/configs/defaults/')
        self.assertEqual(defaults_after.data['paybill'], '555666')

        customer = User.objects.create_user(
            username='notify@example.com',
            email='notify@example.com',
            password='UserPassword!23',
        )
        sync_user_role(customer, CustomerProfile.ROLE_CUSTOMER)
        create_notification(
            title='Invoice ready',
            message='Please pay',
            notification_type='invoice',
            email='notify@example.com',
        )
        self.client.force_authenticate(user=customer)
        notif_resp = self.client.get('/api/v1/auth/notifications/')
        self.assertEqual(notif_resp.status_code, 200)
        self.assertEqual(len(notif_resp.data['results']), 1)
