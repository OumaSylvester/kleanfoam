import hashlib
import hmac
import json

from django.contrib.auth.models import User
from django.core import mail
from django.test import TestCase, override_settings
from rest_framework.test import APIClient

from auth.models import CustomerProfile, Notification
from auth.permissions import sync_user_role
from services.models import Service, ServiceCategory
from .models import Booking, PaymentTransaction, QuoteRequest


class BookingApiTests(TestCase):
    """Tests for services, bookings, quotes, and email-scoped customer access."""

    def setUp(self):
        self.category = ServiceCategory.objects.create(
            name='Residential & Office Cleaning',
            slug='residential-office-cleaning',
        )
        self.service = Service.objects.create(
            category=self.category,
            name='Deep cleaning',
            slug='deep-cleaning',
            summary='Detailed home cleaning',
            price_mode='starting',
            starting_price='4500.00',
        )
        self.client = APIClient()

    def test_guest_can_submit_booking_not_started(self):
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
        self.assertEqual(booking.status, 'not_started')
        self.assertTrue(booking.invoice_number.startswith('KF-INV-'))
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
        sync_user_role(alice, CustomerProfile.ROLE_CUSTOMER)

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
            name='Laundry Services',
            slug='laundry-services',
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

    def test_admin_can_book_on_behalf_of_customer_and_crud_services(self):
        admin_user = User.objects.create_user(
            username='admin@example.com',
            email='admin@example.com',
            password='admin-password-123',
        )
        sync_user_role(admin_user, CustomerProfile.ROLE_ADMIN)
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

        phone_booking = self.client.post(
            '/api/v1/bookings/',
            {
                'customer_name': 'Caller Client',
                'email': 'caller@example.com',
                'phone': '0700112233',
                'service_slug': slug,
                'location': 'Kilimani',
                'source': 'phone',
                'status': 'scheduled',
                'payment_status': 'unpaid',
                'amount': '3500.00',
                'staff_notes': 'Called reception at 9am',
            },
            format='json',
        )
        self.assertEqual(phone_booking.status_code, 201)
        self.assertEqual(phone_booking.data['source'], 'phone')
        self.assertEqual(phone_booking.data['status'], 'scheduled')
        booking_id = phone_booking.data['id']

        status_resp = self.client.post(
            f'/api/v1/bookings/{booking_id}/update_status/',
            {'status': 'in_progress', 'note': 'Team arrived on site'},
            format='json',
        )
        self.assertEqual(status_resp.status_code, 200)
        self.assertEqual(status_resp.data['status'], 'in_progress')

        protected_delete = self.client.delete(f'/api/v1/services/{slug}/')
        self.assertEqual(protected_delete.status_code, 400)

        self.client.delete(f'/api/v1/bookings/{booking_id}/')
        delete_service = self.client.delete(f'/api/v1/services/{slug}/')
        self.assertEqual(delete_service.status_code, 204)

    @override_settings(DEBUG=True)
    def test_mpesa_stk_push_and_callback_marks_booking_paid(self):
        booking_resp = self.client.post(
            '/api/v1/bookings/',
            {
                'customer_name': 'Mpesa Client',
                'email': 'mpesa@example.com',
                'phone': '0712345678',
                'service_slug': 'deep-cleaning',
                'location': 'Westlands',
            },
            format='json',
        )
        self.assertEqual(booking_resp.status_code, 201)
        booking_id = booking_resp.data['id']
        booking_ref = booking_resp.data['reference']

        stk_resp = self.client.post(
            '/api/v1/payments/mpesa/stk-push/',
            {
                'booking_id': booking_id,
                'booking_reference': booking_ref,
                'phone_number': '0712345678',
            },
            format='json',
        )
        self.assertEqual(stk_resp.status_code, 201)
        checkout_id = stk_resp.data['checkout_request_id']
        self.assertEqual(stk_resp.data['transaction']['phone_number'], '254712345678')

        callback_resp = self.client.post(
            '/api/v1/payments/mpesa/callback/',
            {
                'Body': {
                    'stkCallback': {
                        'CheckoutRequestID': checkout_id,
                        'ResultCode': 0,
                        'ResultDesc': 'The service request is processed successfully.',
                        'CallbackMetadata': {
                            'Item': [
                                {'Name': 'MpesaReceiptNumber', 'Value': 'UJK9988776'},
                            ]
                        },
                    }
                }
            },
            format='json',
        )
        self.assertEqual(callback_resp.status_code, 200)
        booking = Booking.objects.get(pk=booking_id)
        self.assertEqual(booking.payment_status, 'paid')
        tx = PaymentTransaction.objects.get(checkout_request_id=checkout_id)
        self.assertEqual(tx.status, 'success')
        self.assertEqual(tx.provider_reference, 'UJK9988776')

    @override_settings(DEBUG=True, PAYSTACK_SECRET_KEY='sk_test_secret')
    def test_paystack_webhook_signature_marks_booking_paid(self):
        booking = Booking.objects.create(
            customer_name='Card Client',
            email='card@example.com',
            phone='0722334455',
            service=self.service,
            location='Karen',
            amount='4500.00',
        )
        tx = PaymentTransaction.objects.create(
            booking=booking,
            provider='paystack',
            amount='4500.00',
            email='card@example.com',
            provider_reference='PSK-REF-12345',
        )
        payload = json.dumps({
            'event': 'charge.success',
            'data': {'reference': 'PSK-REF-12345'},
        }).encode('utf-8')
        signature = hmac.new(
            b'sk_test_secret',
            payload,
            hashlib.sha512,
        ).hexdigest()

        resp = self.client.post(
            '/api/v1/payments/paystack/webhook/',
            data=payload,
            content_type='application/json',
            HTTP_X_PAYSTACK_SIGNATURE=signature,
        )
        self.assertEqual(resp.status_code, 200)
        booking.refresh_from_db()
        tx.refresh_from_db()
        self.assertEqual(booking.payment_status, 'paid')
        self.assertEqual(tx.status, 'success')

    @override_settings(DEBUG=True)
    def test_send_invoice_weight_prompt_and_completed_review_trigger(self):
        laundry_cat = ServiceCategory.objects.create(
            name='Laundry Services',
            slug='laundry-services',
        )
        laundry_svc = Service.objects.create(
            category=laundry_cat,
            name='Wash and Fold',
            slug='wash-and-fold',
            summary='Per kg laundry',
            supports_weight=True,
            price_per_kg='250.00',
        )
        admin_user = User.objects.create_user(
            username='ops@example.com',
            email='ops@example.com',
            password='AdminPassword!23',
        )
        sync_user_role(admin_user, CustomerProfile.ROLE_ADMIN)
        booking = Booking.objects.create(
            customer_name='Weighted Client',
            email='weighted@example.com',
            phone='0739870214',
            service=laundry_svc,
            location='Kileleshwa',
        )

        self.client.force_authenticate(user=admin_user)
        mail.outbox.clear()
        inv_resp = self.client.post(
            f'/api/v1/bookings/{booking.id}/send_invoice/',
            {'weight_kg': '6.0'},
            format='json',
        )
        self.assertEqual(inv_resp.status_code, 200)
        self.assertEqual(inv_resp.data['amount'], '1500.00')
        self.assertIn('/pay/', inv_resp.data['pay_url'])
        self.assertIn('wa.me/', inv_resp.data['whatsapp_url'])
        self.assertEqual(len(mail.outbox), 1)
        self.assertTrue(
            Notification.objects.filter(
                recipient_email='weighted@example.com',
                notification_type='invoice',
            ).exists()
        )

        prompt_resp = self.client.post(
            f'/api/v1/bookings/{booking.id}/prompt_payment/',
            format='json',
        )
        self.assertEqual(prompt_resp.status_code, 201)
        self.assertEqual(prompt_resp.data['paybill'], '247247')
        self.assertEqual(prompt_resp.data['account'], '312536')

        done_resp = self.client.post(
            f'/api/v1/bookings/{booking.id}/update_status/',
            {'status': 'completed', 'note': 'Delivered clean laundry'},
            format='json',
        )
        self.assertEqual(done_resp.status_code, 200)
        self.assertIn('review_whatsapp_url', done_resp.data)
        self.assertTrue(
            Notification.objects.filter(
                recipient_email='weighted@example.com',
                notification_type='review',
            ).exists()
        )
