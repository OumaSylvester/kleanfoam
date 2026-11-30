from django.test import TestCase
from rest_framework.test import APIClient
from .models import BusinessSettings, ServiceArea

class WebsiteApiTests(TestCase):
    def test_public_settings_endpoint(self):
        BusinessSettings.objects.create(company_name='Kleanfoam Group',email='hello@example.com')
        response=APIClient().get('/api/v1/settings/')
        self.assertEqual(response.status_code,200)
        self.assertEqual(response.data['company_name'],'Kleanfoam Group')
    def test_only_active_areas_are_public(self):
        ServiceArea.objects.create(name='Nairobi',slug='nairobi',is_active=True)
        ServiceArea.objects.create(name='Hidden',slug='hidden',is_active=False)
        response=APIClient().get('/api/v1/service-areas/')
        self.assertEqual(response.status_code,200)
        self.assertEqual(len(response.data['results']),1)
