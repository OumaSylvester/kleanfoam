from django.core.management.base import BaseCommand
from django.utils.text import slugify

from services.models import Service, ServiceCategory

CATALOG = {
    'Laundry Services': {
        'slug': 'laundry-services',
        'description': 'Convenient laundry, pressing, and fabric-care services for homes and businesses.',
        'services': [
            ('Wash and fold', 'Laundry washing and folding for everyday clothing.'),
            ('Wash and iron', 'Laundry care with ironing and neat finishing.'),
            ('Duvet cleaning', 'Fabric care for duvets and bulky bedding.'),
            ('Curtain cleaning', 'Cleaning care for household and commercial curtains.'),
            ('Towel cleaning', 'Laundry care for household and business towels.'),
        ],
    },
    'Residential & Office Cleaning': {
        'slug': 'residential-office-cleaning',
        'description': 'Residential, commercial, and specialist cleaning for homes and offices.',
        'services': [
            ('Deep house cleaning', 'A detailed clean for homes that need more than routine upkeep.'),
            ('General residential cleaning', 'Practical cleaning support for everyday home care.'),
            ('Commercial and office cleaning', 'Cleaning support for professional and shared workspaces.'),
            ('Post-construction cleaning', 'Removal of construction dust and residue before a space is put to use.'),
            ('Upholstery & sofa cleaning', 'Care for upholstered furniture, sofas, and fabric surfaces.'),
            ('Carpet & mattress cleaning', 'Deep hygiene care for carpets and sleeping surfaces.'),
        ],
    },
    'Car Wash & Car Detailing': {
        'slug': 'car-wash-detailing',
        'description': 'Interior and exterior vehicle wash and detailing with care in every detail.',
        'services': [
            ('Exterior car washing', 'Exterior vehicle cleaning and wash care.'),
            ('Interior cleaning', 'Cleaning for vehicle interiors and touch surfaces.'),
            ('Full car detailing', 'A comprehensive clean of vehicle interior and exterior surfaces.'),
            ('Car seat & upholstery cleaning', 'Deep stain and fabric care for vehicle seats.'),
        ],
    },
}


class Command(BaseCommand):
    help = 'Create the initial Kleanfoam service catalogue across the 3 core divisions.'

    def handle(self, *args, **options):
        created = 0
        for order, (category_name, data) in enumerate(CATALOG.items(), start=1):
            category, _ = ServiceCategory.objects.get_or_create(
                slug=data['slug'],
                defaults={
                    'name': category_name,
                    'description': data['description'],
                    'sort_order': order,
                },
            )
            for name, summary in data['services']:
                _, was_created = Service.objects.get_or_create(
                    slug=slugify(name),
                    defaults={
                        'category': category,
                        'name': name,
                        'summary': summary,
                        'price_mode': 'quote',
                    },
                )
                created += int(was_created)
        self.stdout.write(
            self.style.SUCCESS(
                f'Service catalogue ready. {created} services created.'
            )
        )
