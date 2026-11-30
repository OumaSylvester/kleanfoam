from django.test import TestCase
from django.contrib.auth.models import User
from rest_framework.test import APIClient
from .models import ServiceCategory, Service, Booking

class BookingApiTests(TestCase):
    def setUp(self):
        category=ServiceCategory.objects.create(name='Cleaning',slug='cleaning')
        self.service=Service.objects.create(category=category,name='Deep cleaning',slug='deep-cleaning',summary='Detailed home cleaning')
        self.client=APIClient()
    def test_guest_can_submit_booking_pending_review(self):
        response=self.client.post('/api/v1/bookings/',{'customer_name':'Test Customer','email':'test@example.com','phone':'0712345678','service_slug':'deep-cleaning','location':'Nairobi','details':'Two bedroom apartment'},format='json')
        self.assertEqual(response.status_code,201)
        booking=Booking.objects.get()
        self.assertEqual(booking.status,'pending')
        self.assertEqual(response.data['service_name'],'Deep cleaning')
    def test_customer_cannot_list_other_customers_bookings(self):
        user=User.objects.create_user(username='customer',password='safe-password-123')
        self.client.force_authenticate(user=user)
        response=self.client.get('/api/v1/bookings/')
        self.assertEqual(response.status_code,200)
        self.assertEqual(response.data['results'],[])

    def test_guest_can_request_quote_for_multiple_services(self):
        laundry=ServiceCategory.objects.create(name='Laundry',slug='laundry')
        extra=Service.objects.create(category=laundry,name='Wash and fold',slug='wash-and-fold',summary='Wash and fold laundry')
        response=self.client.post('/api/v1/quotes/',{
            'name':'Business Customer','email':'business@example.com','phone':'0712345678',
            'customer_type':'business','service_slugs':['deep-cleaning','wash-and-fold'],
            'location':'Nairobi','project_details':'Weekly cleaning and laundry support.'
        },format='json')
        self.assertEqual(response.status_code,201)
        self.assertEqual(response.data['service_names'],['Deep cleaning','Wash and fold'])
