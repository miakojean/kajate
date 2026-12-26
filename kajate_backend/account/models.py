from django.db import models
from django.contrib.auth.models import AbstractUser
from django.utils.translation import gettext_lazy as _
from django.utils import timezone
from datetime import timedelta
import uuid

class CustomUser(AbstractUser):
    # Les types de comptes principaux

    class AccountType(models.TextChoices):
        FIRM = "firm", _("Firm")
        INDIVIDUAL = "individual", _("Individual")
        COLLABORATOR = "collaborator", _("Collaborator") # Optionnel : pour différencier les comptes invités

    id = models.UUIDField(primary_key=True, default=uuid.uuid4)

    account_type = models.CharField(
        max_length=20,
        choices=AccountType.choices,
        default=AccountType.FIRM,
        verbose_name=_("Type de compte")
    )

    has_changed_password = models.BooleanField(default=False)
    has_completed_onboarding = models.BooleanField(default=False)
    has_completed_advanced_onboarding = models.BooleanField(default=False)
    has_completed_tour = models.BooleanField(default=False)

    def __str__(self):
        return self.username