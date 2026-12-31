import uuid
from django.conf import settings
from django.core.exceptions import ValidationError
from django.db import models


class FiscalYear(models.Model):
    
    class Status(models.TextChoices):
        OPEN = "OPEN", "Ouvert"
        CLOSED = "CLOSED", "Clôturé"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    owner = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="fiscal_years",
    )
    name = models.CharField(max_length=100)  # ex. "Exercice 2026"
    start_date = models.DateField()
    end_date = models.DateField()
    status = models.CharField(
        max_length=10,
        choices=Status.choices,
        default=Status.OPEN,
    )
    is_current = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    closed_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ["-start_date"]
        constraints = [
            models.UniqueConstraint(
                fields=["owner", "name"],
                name="unique_fiscal_year_name_per_owner",
            )
        ]

    def clean(self):
        if self.start_date and self.end_date and self.start_date >= self.end_date:
            raise ValidationError(
                "La date de début doit être antérieure à la date de fin."
            )

    def __str__(self):
        return f"{self.name} ({self.start_date} → {self.end_date})"

class Account(models.Model):
    
    class AccountClass(models.IntegerChoices):
        CAPITAUX = 1, "Classe 1 - Ressources durables"
        IMMOBILISATIONS = 2, "Classe 2 - Actif immobilisé"
        STOCKS = 3, "Classe 3 - Stocks"
        TIERS = 4, "Classe 4 - Tiers"
        TRESORERIE = 5, "Classe 5 - Trésorerie"
        CHARGES = 6, "Classe 6 - Charges"
        PRODUITS = 7, "Classe 7 - Produits"
        AUTRES = 8, "Classe 8 - Autres charges et produits"
        ENGAGEMENTS = 9, "Classe 9 - Engagements hors bilan et analytique"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    owner = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="accounts",
    )
    code = models.CharField(max_length=20)
    label = models.CharField(max_length=255)
    account_class = models.PositiveSmallIntegerField(choices=AccountClass.choices)
    requires_partner = models.BooleanField(default=False)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["code"]
        constraints = [
            models.UniqueConstraint(
                fields=["owner", "code"],
                name="unique_account_code_per_owner",
            )
        ]

    def clean(self):
        if self.code:
            self.code = self.code.strip()
            if not self.code.isdigit():
                raise ValidationError(
                    {"code": "Le numéro de compte doit contenir uniquement des chiffres."}
                )
            first_digit = int(self.code[0])
            if self.account_class and self.account_class != first_digit:
                raise ValidationError(
                    {
                        "account_class": (
                            f"La classe doit correspondre au premier chiffre du compte ({first_digit})."
                        )
                    }
                )

    def save(self, *args, **kwargs):
        if self.code:
            self.code = self.code.strip()
            if self.code[0].isdigit() and not self.account_class:
                self.account_class = int(self.code[0])
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.code} - {self.label}"