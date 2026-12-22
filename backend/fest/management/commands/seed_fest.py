from django.core.management.base import BaseCommand

from fest.seed import seed_database


class Command(BaseCommand):
    help = "Idempotently seed initial Fest 2027 database records."

    def handle(self, *args, **options):
        seed_database()
        self.stdout.write(self.style.SUCCESS("Fest 2027 database seeded successfully."))
