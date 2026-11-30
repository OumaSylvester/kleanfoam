from django.contrib.auth.models import User
from rest_framework import serializers
from .models import CustomerProfile
class RegisterSerializer(serializers.ModelSerializer):
    password=serializers.CharField(write_only=True,min_length=8)
    phone=serializers.CharField(write_only=True,required=False,allow_blank=True)
    full_name=serializers.CharField(write_only=True)
    class Meta: model=User; fields=('id','email','username','full_name','phone','password')
    def validate_email(self,value):
        if User.objects.filter(email__iexact=value).exists(): raise serializers.ValidationError('An account with this email already exists.')
        return value
    def create(self,validated_data):
        full=validated_data.pop('full_name'); phone=validated_data.pop('phone',''); password=validated_data.pop('password'); email=validated_data['email'].lower()
        user=User.objects.create_user(password=password,email=email,first_name=full,username=validated_data.get('username') or email)
        CustomerProfile.objects.create(user=user,phone=phone); return user
class MeSerializer(serializers.ModelSerializer):
    full_name=serializers.SerializerMethodField(); phone=serializers.SerializerMethodField()
    class Meta: model=User; fields=('id','username','email','full_name','phone')
    def get_full_name(self,obj): return obj.get_full_name()
    def get_phone(self,obj): return getattr(getattr(obj,'kleanfoam_profile',None),'phone','')
