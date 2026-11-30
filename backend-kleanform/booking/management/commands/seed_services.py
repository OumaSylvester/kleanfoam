from django.core.management.base import BaseCommand
from django.utils.text import slugify
from booking.models import ServiceCategory, Service

CATALOG = {
    'Cleaning': {
        'slug':'cleaning', 'description':'Residential, commercial and specialist cleaning services.',
        'services':[
            ('Deep house cleaning','A detailed clean for homes that need more than routine upkeep.'),
            ('General residential cleaning','Practical cleaning support for everyday home care.'),
            ('Commercial and office cleaning','Cleaning support for professional and shared workspaces.'),
            ('Post-construction cleaning','Removal of construction dust and residue before a space is put to use.'),
            ('Upholstery cleaning','Care for upholstered furniture and fabric surfaces.'),
            ('Sofa cleaning','Specialist cleaning for fabric and upholstered sofas.'),
            ('Carpet cleaning','Care for carpets in residential and commercial spaces.'),
            ('Mattress cleaning','Cleaning support for mattresses and sleeping surfaces.'),
            ('Seats cleaning','Cleaning for fabric seats in homes, offices and vehicles.'),
        ]},
    'Laundry': {
        'slug':'laundry', 'description':'Convenient laundry and fabric-care services.',
        'services':[
            ('Wash and fold','Laundry washing and folding for everyday clothing.'),
            ('Wash and iron','Laundry care with ironing and neat finishing.'),
            ('Duvet cleaning','Fabric care for duvets and bulky bedding.'),
            ('Curtain cleaning','Cleaning care for household and commercial curtains.'),
            ('Towel cleaning','Laundry care for household and business towels.'),
        ]},
    'Auto Care': {
        'slug':'auto-care', 'description':'Interior and exterior cleaning for vehicles.',
        'services':[
            ('Exterior car washing','Exterior vehicle cleaning and wash care.'),
            ('Interior cleaning','Cleaning for vehicle interiors and touch surfaces.'),
            ('Full car detailing','A more detailed clean of vehicle interior and exterior surfaces.'),
            ('Car seat cleaning','Cleaning care for vehicle seats and upholstery.'),
            ('Interior detailing','Detailed cleaning of vehicle interior surfaces.'),
        ]},
}

class Command(BaseCommand):
    help='Create the initial Kleanfoam service catalogue without adding prices or business claims.'
    def handle(self,*args,**options):
        created=0
        for category_name,data in CATALOG.items():
            category,_=ServiceCategory.objects.get_or_create(slug=data['slug'],defaults={'name':category_name,'description':data['description']})
            for name,summary in data['services']:
                _,was_created=Service.objects.get_or_create(slug=slugify(name),defaults={'category':category,'name':name,'summary':summary,'price_mode':'quote'})
                created += int(was_created)
        self.stdout.write(self.style.SUCCESS(f'Service catalogue ready. {created} services created; no prices were invented.'))
