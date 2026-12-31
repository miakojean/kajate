from rest_framework import serializers

from .models import FiscalYear, Account


class FiscalYearSerializer(serializers.ModelSerializer):
    class Meta:
        model = FiscalYear
        fields = [
            "id",
            "name",
            "start_date",
            "end_date",
            "status",
            "is_current",
            "created_at",
            "closed_at",
        ]
        read_only_fields = [
            "id",
            "status",
            "created_at",
            "closed_at",
        ]

    def validate(self, attrs):
        start_date = attrs.get(
            "start_date", getattr(self.instance, "start_date", None)
        )
        end_date = attrs.get(
            "end_date", getattr(self.instance, "end_date", None)
        )

        if start_date and end_date and start_date >= end_date:
            raise serializers.ValidationError(
                {
                    "end_date": "La date de fin doit être postérieure à la date de début."
                }
            )

        request = self.context.get("request")
        name = attrs.get("name", getattr(self.instance, "name", "")).strip()
        attrs["name"] = name

        if request and request.user.is_authenticated and name:
            qs = FiscalYear.objects.filter(owner=request.user, name__iexact=name)
            if self.instance is not None:
                qs = qs.exclude(pk=self.instance.pk)
            if qs.exists():
                raise serializers.ValidationError(
                    {"name": "Un exercice fiscal portant ce nom existe déjà."}
                )

        return attrs

class AccountSerializer(serializers.ModelSerializer):
    account_class_display = serializers.CharField(
        source="get_account_class_display",
        read_only=True,
    )

    class Meta:
        model = Account
        fields = [
            "id",
            "code",
            "label",
            "account_class",
            "account_class_display",
            "requires_partner",
            "is_active",
            "created_at",
            "updated_at",
        ]
        read_only_fields = [
            "id",
            "account_class",
            "account_class_display",
            "created_at",
            "updated_at",
        ]

    def validate_code(self, value):
        code = value.strip()
        if not code.isdigit():
            raise serializers.ValidationError(
                "Le numéro de compte doit contenir uniquement des chiffres."
            )
        if code[0] == "0":
            raise serializers.ValidationError(
                "Un numéro de compte SYSCOHADA commence par un chiffre entre 1 et 9."
            )
        return code

    def validate(self, attrs):
        request = self.context.get("request")
        code = attrs.get("code", getattr(self.instance, "code", "")).strip()

        if "label" in attrs:
            attrs["label"] = attrs["label"].strip()

        if request and request.user.is_authenticated and code:
            qs = Account.objects.filter(owner=request.user, code=code)
            if self.instance is not None:
                qs = qs.exclude(pk=self.instance.pk)
            if qs.exists():
                raise serializers.ValidationError(
                    {"code": "Ce numéro de compte existe déjà dans votre plan comptable."}
                )

        attrs["account_class"] = int(code[0])
        return attrs