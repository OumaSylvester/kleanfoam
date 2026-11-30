import uuid
from django.db import models
from django.contrib.auth.models import User
class ServiceCategory(models.Model):
    name=models.CharField(max_length=120); slug=models.SlugField(unique=True); description=models.TextField(blank=True); image=models.ImageField(upload_to='categories/',blank=True); sort_order=models.PositiveIntegerField(default=0); is_active=models.BooleanField(default=True)
    class Meta: ordering=('sort_order','name')
    def __str__(self): return self.name
class Service(models.Model):
    category=models.ForeignKey(ServiceCategory,on_delete=models.PROTECT,related_name='services'); name=models.CharField(max_length=160); slug=models.SlugField(unique=True); summary=models.CharField(max_length=280); description=models.TextField(blank=True); image=models.ImageField(upload_to='services/',blank=True); benefits=models.JSONField(default=list,blank=True); price_mode=models.CharField(max_length=20,choices=[('quote','Request a quote'),('starting','Starting from')],default='quote'); starting_price=models.DecimalField(max_digits=12,decimal_places=2,null=True,blank=True); is_active=models.BooleanField(default=True); created_at=models.DateTimeField(auto_now_add=True)
    class Meta: ordering=('category__sort_order','name')
    def __str__(self): return self.name
class Booking(models.Model):
    STATUS=[('pending','Pending'),('review','Under Review'),('approved','Approved'),('scheduled','Scheduled'),('progress','In Progress'),('completed','Completed'),('cancelled','Cancelled'),('rejected','Rejected')]
    PAYMENT=[('not_applicable','Not applicable'),('unpaid','Unpaid'),('paid','Paid'),('refunded','Refunded')]
    reference=models.UUIDField(default=uuid.uuid4,editable=False,unique=True); customer=models.ForeignKey(User,on_delete=models.SET_NULL,null=True,blank=True,related_name='kleanfoam_bookings'); customer_name=models.CharField(max_length=160); email=models.EmailField(); phone=models.CharField(max_length=30); service=models.ForeignKey(Service,on_delete=models.PROTECT,related_name='bookings'); property_type=models.CharField(max_length=80,blank=True); location=models.CharField(max_length=220); preferred_date=models.DateField(null=True,blank=True); preferred_time=models.CharField(max_length=40,blank=True); details=models.TextField(blank=True); status=models.CharField(max_length=20,choices=STATUS,default='pending'); payment_status=models.CharField(max_length=20,choices=PAYMENT,default='not_applicable'); staff_notes=models.TextField(blank=True); created_at=models.DateTimeField(auto_now_add=True); updated_at=models.DateTimeField(auto_now=True)
    class Meta: ordering=('-created_at',)
    def __str__(self): return f'{self.reference} - {self.customer_name}'
class BookingStatusHistory(models.Model):
    booking=models.ForeignKey(Booking,on_delete=models.CASCADE,related_name='history'); status=models.CharField(max_length=20,choices=Booking.STATUS); note=models.CharField(max_length=300,blank=True); changed_by=models.ForeignKey(User,on_delete=models.SET_NULL,null=True,blank=True); created_at=models.DateTimeField(auto_now_add=True)
    class Meta: ordering=('created_at',)
class QuoteRequest(models.Model):
    STATUS=[('new','New'),('review','Under Review'),('assessment','Site Assessment Required'),('prepared','Quotation Prepared'),('sent','Sent to Customer'),('accepted','Accepted'),('declined','Declined'),('expired','Expired')]
    reference=models.UUIDField(default=uuid.uuid4,editable=False,unique=True); customer=models.ForeignKey(User,on_delete=models.SET_NULL,null=True,blank=True,related_name='kleanfoam_quotes'); name=models.CharField(max_length=160); email=models.EmailField(); phone=models.CharField(max_length=30); customer_type=models.CharField(max_length=20,choices=[('individual','Individual'),('business','Business')],default='individual'); services=models.ManyToManyField(Service,related_name='quote_requests'); location=models.CharField(max_length=220); project_details=models.TextField(); preferred_date=models.DateField(null=True,blank=True); status=models.CharField(max_length=20,choices=STATUS,default='new'); internal_notes=models.TextField(blank=True); quoted_amount=models.DecimalField(max_digits=12,decimal_places=2,null=True,blank=True); terms=models.TextField(blank=True); valid_until=models.DateField(null=True,blank=True); created_at=models.DateTimeField(auto_now_add=True)
    class Meta: ordering=('-created_at',)
    def __str__(self): return f'{self.reference} - {self.name}'
