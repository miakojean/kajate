from django.urls import path
from rest_framework_simplejwt.views import TokenRefreshView

from .views import (
    ChangePasswordView,
    CollaborateurView,
    CollaboratorCodeView,
    CollaboratorRoleView,
    LoginView,
    LogoutView,
    OnboardingStatusView,
    OnboardingTourView,
    ProfileView,
    RegisterView,
    TokenExchangeView,
)

urlpatterns = [
    path('register/', RegisterView.as_view(), name='account-register'),
    path('login/', LoginView.as_view(), name='account-login'),
    path('logout/', LogoutView.as_view(), name='account-logout'),
    path('token/', TokenExchangeView.as_view(), name='account-token'),
    path('token/refresh/', TokenRefreshView.as_view(), name='account-token-refresh'),
    path('profile/', ProfileView.as_view(), name='account-profile'),
    path('change-password/', ChangePasswordView.as_view(), name='account-change-password'),
    path('collaborators/', CollaborateurView.as_view(), name='account-collaborators'),
    path(
        'collaborators/<uuid:member_id>/role/',
        CollaboratorRoleView.as_view(),
        name='account-collaborator-role',
    ),
    path('activation-code/', CollaboratorCodeView.as_view(), name='account-activation-code'),
    path('onboarding/status/', OnboardingStatusView.as_view(), name='account-onboarding-status'),
    path('onboarding/tour/', OnboardingTourView.as_view(), name='account-onboarding-tour'),
]