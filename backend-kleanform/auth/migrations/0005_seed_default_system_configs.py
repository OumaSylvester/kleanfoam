from django.db import migrations


def seed_system_configs(apps, schema_editor):
    SystemConfig = apps.get_model('kleanfoam_accounts', 'SystemConfig')
    initial_defaults = [
        ('Paybill', '247247', True),
        ('Acc', '312536', True),
        ('Whatsapp Number', '+254739870214', True),
        ('Tel Number', '0739870214', True),
        (
            'Google Review Link',
            'https://www.google.com/search?q=Kleanfoam+Group+reviews',
            True,
        ),
    ]
    for name, value, is_default in initial_defaults:
        if not SystemConfig.objects.filter(name=name).exists():
            SystemConfig.objects.create(
                name=name,
                value=value,
                is_default=is_default,
            )


def unseed_system_configs(apps, schema_editor):
    pass


class Migration(migrations.Migration):

    dependencies = [
        ('kleanfoam_accounts', '0004_systemconfig_notification'),
    ]

    operations = [
        migrations.RunPython(seed_system_configs, unseed_system_configs),
    ]
