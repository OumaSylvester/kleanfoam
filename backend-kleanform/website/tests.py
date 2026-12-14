from django.contrib.auth.models import User
from django.test import TestCase
from rest_framework.test import APIClient

from auth.models import CustomerProfile
from auth.permissions import sync_user_role
from .models import BusinessSettings, Review, ServiceArea


class WebsiteApiTests(TestCase):
    """Tests for settings, service areas, and client reviews visibility."""

    def test_public_settings_endpoint(self):
        BusinessSettings.objects.create(
            company_name='Kleanfoam Group',
            email='hello@example.com',
        )
        response = APIClient().get('/api/v1/settings/')
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data['company_name'], 'Kleanfoam Group')

    def test_only_active_areas_are_public(self):
        ServiceArea.objects.create(name='Nairobi', slug='nairobi', is_active=True)
        ServiceArea.objects.create(name='Hidden', slug='hidden', is_active=False)
        response = APIClient().get('/api/v1/service-areas/')
        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(response.data['results']), 1)

    def test_reviews_show_to_customers_and_admin_toggle(self):
        Review.objects.create(
            customer_name='Visible Client',
            rating=5,
            comment='Excellent detailing!',
            show_to_customers=True,
        )
        hidden_review = Review.objects.create(
            customer_name='Pending Client',
            rating=4,
            comment='Great laundry pickup',
            show_to_customers=False,
        )

        client = APIClient()
        public_list = client.get('/api/v1/reviews/')
        self.assertEqual(public_list.status_code, 200)
        self.assertEqual(len(public_list.data['results']), 1)

        admin_user = User.objects.create_user(
            username='admin@example.com',
            email='admin@example.com',
            password='AdminPassword!23',
        )
        sync_user_role(admin_user, CustomerProfile.ROLE_ADMIN)
        client.force_authenticate(user=admin_user)

        toggle_resp = client.post(
            f'/api/v1/reviews/{hidden_review.id}/toggle_visibility/',
            format='json',
        )
        self.assertEqual(toggle_resp.status_code, 200)
        self.assertTrue(toggle_resp.data['show_to_customers'])

        client.force_authenticate(user=None)
        public_after = client.get('/api/v1/reviews/')
        self.assertEqual(len(public_after.data['results']), 2)
