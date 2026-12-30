from django.db import transaction
from django.utils import timezone
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import FiscalYear
from .serializers import FiscalYearSerializer


class FiscalYearListCreateView(APIView):
    
    permission_classes = [IsAuthenticated]

    def get(self, request):
        fiscal_years = FiscalYear.objects.filter(owner=request.user).order_by(
            "-start_date"
        )
        serializer = FiscalYearSerializer(fiscal_years, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)

    def post(self, request):
        serializer = FiscalYearSerializer(
            data=request.data, context={"request": request}
        )
        serializer.is_valid(raise_exception=True)

        with transaction.atomic():
            has_existing = FiscalYear.objects.filter(owner=request.user).exists()
            is_current = serializer.validated_data.get(
                "is_current", not has_existing
            )

            if is_current:
                FiscalYear.objects.filter(
                    owner=request.user, is_current=True
                ).update(is_current=False)

            fiscal_year = serializer.save(
                owner=request.user, is_current=is_current
            )

        return Response(
            FiscalYearSerializer(fiscal_year).data,
            status=status.HTTP_201_CREATED,
        )


class FiscalYearDetailView(APIView):
    permission_classes = [IsAuthenticated]

    def get_object(self, request, pk):
        return FiscalYear.objects.filter(owner=request.user, pk=pk).first()

    def get(self, request, pk):
        fiscal_year = self.get_object(request, pk)
        if not fiscal_year:
            return Response(
                {"error": "Exercice fiscal introuvable."},
                status=status.HTTP_404_NOT_FOUND,
            )
        return Response(FiscalYearSerializer(fiscal_year).data)

    def patch(self, request, pk):
        fiscal_year = self.get_object(request, pk)
        if not fiscal_year:
            return Response(
                {"error": "Exercice fiscal introuvable."},
                status=status.HTTP_404_NOT_FOUND,
            )

        if fiscal_year.status == FiscalYear.Status.CLOSED:
            return Response(
                {"error": "Un exercice clôturé ne peut plus être modifié."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        serializer = FiscalYearSerializer(
            fiscal_year,
            data=request.data,
            partial=True,
            context={"request": request},
        )
        serializer.is_valid(raise_exception=True)

        with transaction.atomic():
            if serializer.validated_data.get("is_current"):
                FiscalYear.objects.filter(
                    owner=request.user, is_current=True
                ).exclude(pk=fiscal_year.pk).update(is_current=False)

            updated = serializer.save()

        return Response(FiscalYearSerializer(updated).data)

    def delete(self, request, pk):
        fiscal_year = self.get_object(request, pk)
        if not fiscal_year:
            return Response(
                {"error": "Exercice fiscal introuvable."},
                status=status.HTTP_404_NOT_FOUND,
            )

        if fiscal_year.status == FiscalYear.Status.CLOSED:
            return Response(
                {"error": "Impossible de supprimer un exercice clôturé."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        fiscal_year.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class FiscalYearCloseView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, pk):
        fiscal_year = FiscalYear.objects.filter(
            owner=request.user, pk=pk
        ).first()
        if not fiscal_year:
            return Response(
                {"error": "Exercice fiscal introuvable."},
                status=status.HTTP_404_NOT_FOUND,
            )

        if fiscal_year.status == FiscalYear.Status.CLOSED:
            return Response(
                {"error": "Cet exercice est déjà clôturé."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        fiscal_year.status = FiscalYear.Status.CLOSED
        fiscal_year.closed_at = timezone.now()
        fiscal_year.save(update_fields=["status", "closed_at"])

        return Response(
            FiscalYearSerializer(fiscal_year).data, status=status.HTTP_200_OK
        )