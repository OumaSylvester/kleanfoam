from django.contrib.auth.models import User
from django.test import TestCase
from rest_framework.test import APIClient

from auth.models import CustomerProfile
from .models import Booking, QuoteRequest, Service, ServiceCategory


class BookingApiTests(TestCase):
    """Tests for services, bookings, quotes, and email-scoped customer access."""

    def setUp(self):
        self.category = ServiceCategory.objects.create(
            name='Cleaning',
            slug='cleaning',
        )
        self.service = Service.objects.create(
            category=self.category,
            name='Deep cleaning',
            slug='deep-cleaning',
            summary='Detailed home cleaning',
        )
        self.client = APIClient()

    def test_guest_can_submit_booking_pending_review(self):
        response = self.client.post(
            '/api/v1/bookings/',
            {
                'customer_name': 'Test Customer',
                'email': 'test@example.com',
                'phone': '0712345678',
                'service_slug': 'deep-cleaning',
                'location': 'Nairobi',
                'details': 'Two bedroom apartment',
            },
            format='json',
        )
        self.assertEqual(response.status_code, 201)
        booking = Booking.objects.get()
        self.assertEqual(booking.status, 'pending')
        self.assertEqual(response.data['service_name'], 'Deep cleaning')

    def test_customer_bookings_filtered_by_email_and_exclude_others(self):
        Booking.objects.create(
            customer_name='Alice Guest',
            email='alice@example.com',
            phone='0711000001',
            service=self.service,
            location='Westlands',
        )
        Booking.objects.create(
            customer_name='Bob Other',
            email='bob@example.com',
            phone='0711000002',
            service=self.service,
            location='Karen',
        )

        alice = User.objects.create_user(
            username='alice@example.com',
            email='alice@example.com',
            password='safe-password-123',
        )
        CustomerProfile.objects.create(user=alice, is_admin=False)

        self.client.force_authenticate(user=alice)
        response = self.client.get('/api/v1/bookings/')
        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(response.data['results']), 1)
        self.assertEqual(
            response.data['results'][0]['email'],
            'alice@example.com',
        )

    def test_customer_cannot_list_other_customers_bookings(self):
        Booking.objects.create(
            customer_name='Other Guest',
            email='other@example.com',
            phone='0712345678',
            service=self.service,
            location='Nairobi',
        )
        user = User.objects.create_user(
            username='customer',
            password='safe-password-123',
        )
        self.client.force_authenticate(user=user)
        response = self.client.get('/api/v1/bookings/')
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data['results'], [])

    def test_guest_can_request_quote_for_multiple_services(self):
        laundry = ServiceCategory.objects.create(
            name='Laundry',
            slug='laundry',
        )
        Service.objects.create(
            category=laundry,
            name='Wash and fold',
            slug='wash-and-fold',
            summary='Wash and fold laundry',
        )
        response = self.client.post(
            '/api/v1/quotes/',
            {
                'name': 'Business Customer',
                'email': 'business@example.com',
                'phone': '0712345678',
                'customer_type': 'business',
                'service_slugs': ['deep-cleaning', 'wash-and-fold'],
                'location': 'Nairobi',
                'project_details': 'Weekly cleaning and laundry support.',
            },
            format='json',
        )
        self.assertEqual(response.status_code, 201)
        self.assertEqual(
            response.data['service_names'],
            ['Deep cleaning', 'Wash and fold'],
        )
        self.assertEqual(QuoteRequest.objects.count(), 1)

    def test_admin_can_crud_services_and_update_booking_status(self):
        admin_user = User.objects.create_user(
            username='admin@example.com',
            email='admin@example.com',
            password='admin-password-123',
        )
        CustomerProfile.objects.create(user=admin_user, is_admin=True)
        self.client.force_authenticate(user=admin_user)

        create_service = self.client.post(
            '/api/v1/services/',
            {
                'category': self.category.id,
                'name': 'Sofa Steam Care',
                'summary': 'Steam cleaning for sofas',
                'price_mode': 'starting',
                'starting_price': '3500.00',
                'benefits': ['Eco-friendly', 'Fast dry'],
            },
            format='json',
        )
        self.assertEqual(create_service.status_code, 201)
        slug = create_service.data['slug']

        update_service = self.client.patch(
            f'/api/v1/services/{slug}/',
            {'starting_price': '4000.00'},
            format='json',
        )
        self.assertEqual(update_service.status_code, 200)
        self.assertEqual(update_service.data['starting_price'], '4000.00')

        booking = Booking.objects.create(
            customer_name='Jane Doe',
            email='jane@example.com',
            phone='0700112233',
            service=self.service,
            location='Kilimani',
        )
        status_resp = self.client.post(
            f'/api/v1/bookings/{booking.id}/update_status/',
            {'status': 'approved', 'note': 'Confirmed by dispatch'},
            format='json',
        )
        self.assertEqual(status_resp.status_code, 200)
        self.assertEqual(status_resp.data['status'], 'approved')
        self.assertEqual(booking.history.count(), 1)

        delete_service = self.client.delete(f'/api/v1/services/{slug}/')
        self.assertEqual(delete_service.status_code, 204)
