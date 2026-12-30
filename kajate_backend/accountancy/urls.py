from django.urls import path

from .views import (
    FiscalYearCloseView,
    FiscalYearDetailView,
    FiscalYearListCreateView,
)

urlpatterns = [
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
]