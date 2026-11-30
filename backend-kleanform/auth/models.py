from django.db import models
from django.contrib.auth.models import User
class CustomerProfile(models.Model):
    user=models.OneToOneField(User,on_delete=models.CASCADE,related_name='kleanfoam_profile')
    phone=models.CharField(max_length=30,blank=True)
    created_at=models.DateTimeField(auto_now_add=True)
    def __str__(self): return self.user.get_full_name() or self.user.username
