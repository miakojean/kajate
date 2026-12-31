from django.urls import path

from .views import (
    AccountDetailView,
    AccountListCreateView,
    AccountSeedView,
    AccountSuggestCodeView,
    FiscalYearCloseView,
    FiscalYearDetailView,
    FiscalYearListCreateView,
)

urlpatterns = [
    # Exercices fiscaux
    path(
        "fiscal-years/",
        FiscalYearListCreateView.as_view(),
        name="fiscal-year-list-create",
    ),
    path(
        "fiscal-years/<uuid:pk>/",
        FiscalYearDetailView.as_view(),
        name="fiscal-year-detail",
    ),
    path(
        "fiscal-years/<uuid:pk>/close/",
        FiscalYearCloseView.as_view(),
        name="fiscal-year-close",
    ),
    # Plan comptable
    path(
        "accounts/",
        AccountListCreateView.as_view(),
        name="account-list-create",
    ),
    path(
        "accounts/seed/",
        AccountSeedView.as_view(),
        name="account-seed",
    ),
    path(
        "accounts/suggest-code/",
        AccountSuggestCodeView.as_view(),
        name="account-suggest-code",
    ),
    path(
        "accounts/<uuid:pk>/",
        AccountDetailView.as_view(),
        name="account-detail",
    ),
]