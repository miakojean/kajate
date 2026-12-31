from django.db import transaction
from django.utils import timezone
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from django.db.models import Q
from .models import Account, FiscalYear
from .serializers import AccountSerializer, FiscalYearSerializer

BASE_ACCOUNTS = [
    # Classe 4 - Tiers
    {"code": "4011", "label": "Fournisseurs", "account_class": 4, "requires_partner": True},
    {"code": "411", "label": "Clients", "account_class": 4, "requires_partner": True},
    {"code": "422", "label": "Personnel, rémunérations dues", "account_class": 4, "requires_partner": True},
    {"code": "4431", "label": "TVA facturée (collectée)", "account_class": 4, "requires_partner": False},
    {"code": "4452", "label": "TVA récupérable (déductible)", "account_class": 4, "requires_partner": False},
    # Classe 5 - Trésorerie
    {"code": "521", "label": "Banques", "account_class": 5, "requires_partner": False},
    {"code": "571", "label": "Caisse", "account_class": 5, "requires_partner": False},
    # Classe 6 - Charges
    {"code": "601", "label": "Achats de marchandises", "account_class": 6, "requires_partner": False},
    {"code": "6052", "label": "Fournitures non stockables - Électricité", "account_class": 6, "requires_partner": False},
    {"code": "606", "label": "Achats non stockés de matières et fournitures", "account_class": 6, "requires_partner": False},
    {"code": "6281", "label": "Frais de téléphone et télécoms", "account_class": 6, "requires_partner": False},
    # Classe 7 - Produits
    {"code": "701", "label": "Ventes de marchandises", "account_class": 7, "requires_partner": False},
    {"code": "706", "label": "Services vendus", "account_class": 7, "requires_partner": False},
]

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

class AccountListCreateView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        queryset = Account.objects.filter(owner=request.user).order_by("code")

        account_class = request.query_params.get("account_class")
        if account_class and account_class.isdigit():
            queryset = queryset.filter(account_class=int(account_class))

        is_active = request.query_params.get("is_active")
        if is_active is not None:
            if is_active.lower() == "true":
                queryset = queryset.filter(is_active=True)
            elif is_active.lower() == "false":
                queryset = queryset.filter(is_active=False)

        search = request.query_params.get("search", "").strip()
        if search:
            queryset = queryset.filter(
                Q(code__icontains=search) | Q(label__icontains=search)
            )

        serializer = AccountSerializer(queryset, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)

    def post(self, request):
        serializer = AccountSerializer(
            data=request.data,
            context={"request": request},
        )
        serializer.is_valid(raise_exception=True)
        account = serializer.save(owner=request.user)
        return Response(
            AccountSerializer(account).data,
            status=status.HTTP_201_CREATED,
        )


class AccountDetailView(APIView):
    permission_classes = [IsAuthenticated]

    def get_object(self, request, pk):
        return Account.objects.filter(owner=request.user, pk=pk).first()

    def get(self, request, pk):
        account = self.get_object(request, pk)
        if not account:
            return Response(
                {"error": "Compte introuvable."},
                status=status.HTTP_404_NOT_FOUND,
            )
        return Response(AccountSerializer(account).data, status=status.HTTP_200_OK)

    def patch(self, request, pk):
        account = self.get_object(request, pk)
        if not account:
            return Response(
                {"error": "Compte introuvable."},
                status=status.HTTP_404_NOT_FOUND,
            )

        serializer = AccountSerializer(
            account,
            data=request.data,
            partial=True,
            context={"request": request},
        )
        serializer.is_valid(raise_exception=True)
        updated = serializer.save()
        return Response(AccountSerializer(updated).data, status=status.HTTP_200_OK)

    def delete(self, request, pk):
        account = self.get_object(request, pk)
        if not account:
            return Response(
                {"error": "Compte introuvable."},
                status=status.HTTP_404_NOT_FOUND,
            )
        account.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class AccountSeedView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        to_create = [
            Account(
                owner=request.user,
                code=item["code"],
                label=item["label"],
                account_class=item["account_class"],
                requires_partner=item["requires_partner"],
            )
            for item in BASE_ACCOUNTS
        ]
        Account.objects.bulk_create(to_create, ignore_conflicts=True)
        accounts = Account.objects.filter(owner=request.user).order_by("code")
        return Response(
            AccountSerializer(accounts, many=True).data,
            status=status.HTTP_200_OK,
        )


class AccountSuggestCodeView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        parent_code = request.query_params.get("parent", "").strip()
        if not parent_code or not parent_code.isdigit():
            return Response(
                {"error": "Paramètre 'parent' numérique requis (ex. ?parent=6052)."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        existing_codes = (
            Account.objects.filter(owner=request.user, code__startswith=parent_code)
            .exclude(code=parent_code)
            .values_list("code", flat=True)
        )

        max_suffix = 0
        for code in existing_codes:
            suffix = code[len(parent_code):]
            if suffix.isdigit():
                max_suffix = max(max_suffix, int(suffix))

        suggested_code = f"{parent_code}{max_suffix + 1:02d}"
        return Response(
            {"parent": parent_code, "suggested_code": suggested_code},
            status=status.HTTP_200_OK,
        )