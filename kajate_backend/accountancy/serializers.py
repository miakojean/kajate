from rest_framework import serializers

from .models import FiscalYear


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