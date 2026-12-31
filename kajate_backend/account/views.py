from .models import CustomUser, Collaborator, CollaboratorInvitation, ActivationCode
from .permissions import get_user_firm, is_firm_admin
from .serializers import (
    ActivationCodeSerializer,
    CollaboratorInvitationSerializer,
    CollaboratorSerializer,
    CustomUserSerializer,
    PKCEParamsSerializer,
    TokenExchangeSerializer,
)
from .utils import (
    build_desktop_redirect,
    consume_auth_code,
    generate_activation_code,
    generate_temporary_password,
    get_invitations_data,
    get_owner_data,
    send_invitation_email,
)
from django.contrib.auth import authenticate
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError
from django.db import IntegrityError, transaction

from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.pagination import PageNumberPagination
from rest_framework_simplejwt.exceptions import TokenError
from rest_framework_simplejwt.tokens import RefreshToken

from django.utils import timezone

# Create your views here.

class RegisterView(APIView):
    permission_classes = [AllowAny]
    throttle_scope = 'auth_register'

    def post(self, request):
        serializer = CustomUserSerializer(data=request.data)
        pkce_serializer = PKCEParamsSerializer(data=request.data)

        # On valide les deux AVANT de créer l'utilisateur (évite un compte orphelin)
        serializer.is_valid(raise_exception=True)
        pkce_serializer.is_valid(raise_exception=True)
        pkce = pkce_serializer.validated_data

        with transaction.atomic():
            user = serializer.save()
            activation_code = generate_activation_code(user)
            redirect_url = None
            if pkce['redirect_uri']:
                redirect_url = build_desktop_redirect(
                    user=user,
                    code_challenge=pkce['code_challenge'],
                    state=pkce['state'],
                    redirect_uri=pkce['redirect_uri'],
                )

        # À déclencher en tâche asynchrone (Celery / Huey) pour ne pas ralentir l'ouverture de Kajate :
        # send_activation_email_task.delay(str(user.id), activation_code)

        return Response(
            {
                **serializer.data,
                'redirect_url': redirect_url,
                'email_verification_sent': False,  # passer à True une fois l'envoi branché
            },
            status=status.HTTP_201_CREATED,
        )

class ProfileView(APIView):

    permission_classes = [IsAuthenticated]

    def get(self, request):
        user = request.user
        serializer = CustomUserSerializer(user)
        return Response(serializer.data, status=200)

    def put(self, request):
        user = request.user
        serializer = CustomUserSerializer(user, data=request.data, partial=True)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data, status=200)
        return Response(serializer.errors, status=400)

    def patch(self, request):
        user = request.user
        serializer = CustomUserSerializer(user, data=request.data, partial=True)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data, status=200)
        return Response(serializer.errors, status=400)


class ChangePasswordView(APIView):

    permission_classes = [IsAuthenticated]

    def post(self, request):
        old_password = request.data.get('old_password')
        new_password = request.data.get('new_password')
        confirm_password = request.data.get('confirm_password')

        if not old_password or not new_password or not confirm_password:
            return Response(
                {'error': 'Les anciens et nouveaux mots de passe sont requis.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if not request.user.check_password(old_password):
            return Response(
                {'error': 'L\'ancien mot de passe est incorrect.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if new_password != confirm_password:
            return Response(
                {'error': 'Les nouveaux mots de passe ne correspondent pas.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            validate_password(new_password, request.user)
        except ValidationError as error:
            return Response(
                {'error': error.messages},
                status=status.HTTP_400_BAD_REQUEST,
            )

        request.user.set_password(new_password)
        request.user.has_changed_password = True
        request.user.save(update_fields=['password', 'has_changed_password'])

        return Response(
            {'message': 'Mot de passe modifié avec succès.'},
            status=status.HTTP_200_OK,
        )


class LogoutView(APIView):

    permission_classes = [IsAuthenticated]

    def post(self, request):
        refresh_token = request.data.get('refresh')
        if not refresh_token:
            return Response(
                {'error': 'Le refresh token est requis.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            RefreshToken(refresh_token).blacklist()
        except TokenError:
            return Response(
                {'error': 'Refresh token invalide ou déjà révoqué.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        return Response(status=status.HTTP_204_NO_CONTENT)


class LoginView(APIView):
    permission_classes = [AllowAny]
    throttle_scope = 'auth_login'

    def post(self, request):
        pkce_serializer = PKCEParamsSerializer(data=request.data)
        pkce_serializer.is_valid(raise_exception=True)
        pkce = pkce_serializer.validated_data

        email = request.data.get('email')
        username = request.data.get('username')
        password = request.data.get('password')

        if not password or (not email and not username):
            return Response(
                {'error': 'Identifiants et mot de passe requis.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if email or (username and '@' in username):
            lookup_email = (email or username).strip().lower()
            user_obj = CustomUser.objects.filter(email__iexact=lookup_email).first()
            if not user_obj:
                return Response(
                    {'error': 'Email ou mot de passe incorrect.'},
                    status=status.HTTP_401_UNAUTHORIZED,
                )
            username = user_obj.username

        user = authenticate(request, username=username, password=password)
        if user is None:
            return Response(
                {'error': 'Identifiants incorrects.'},
                status=status.HTTP_401_UNAUTHORIZED,
            )

        with transaction.atomic():
            invitations = CollaboratorInvitation.objects.select_for_update().filter(
                user=user,
                accepted_at__isnull=True,
            )
            for invitation in invitations:
                Collaborator.objects.get_or_create(
                    main_account=invitation.main_account,
                    user=user,
                    defaults={'role': invitation.role},
                )
                invitation.accepted_at = timezone.now()
                invitation.save(update_fields=['accepted_at'])

            redirect_url = None
            if pkce['redirect_uri']:
                redirect_url = build_desktop_redirect(
                    user=user,
                    code_challenge=pkce['code_challenge'],
                    state=pkce['state'],
                    redirect_uri=pkce['redirect_uri'],
                )

        user_data = CustomUserSerializer(user).data

        # Flux desktop via navigateur : pas de JWT retourné au navigateur
        if redirect_url:
            return Response(
                {
                    'redirect_url': redirect_url,
                    'user': user_data,
                },
                status=status.HTTP_200_OK,
            )

        refresh = RefreshToken.for_user(user)
        return Response(
            {
                'refresh': str(refresh),
                'access': str(refresh.access_token),
                'user': user_data,
            },
            status=status.HTTP_200_OK,
        )

# ====================== Collaborateurs =================================

class CollaborateurView(APIView):

    permission_classes = [IsAuthenticated]

    def post(self, request):
        if not is_firm_admin(request.user):
            return Response(
                {'error': 'Action réservée aux administrateurs du cabinet.'},
                status=status.HTTP_403_FORBIDDEN,
            )

        firm = get_user_firm(request.user)
        serializer = CollaboratorSerializer(data=request.data)

        if serializer.is_valid():
            email = serializer.validated_data.get('email')
            role = serializer.validated_data.get('role') or Collaborator.Roles.EDITOR

            try:
                with transaction.atomic():
                    user = CustomUser.objects.filter(email__iexact=email).first()
                    if user and user.id == firm.id:
                        return Response(
                            {'error': 'Cet utilisateur est déjà le propriétaire du cabinet.'},
                            status=status.HTTP_400_BAD_REQUEST,
                        )

                    invitation = None
                    if user:
                        if Collaborator.objects.filter(main_account=firm, user=user).exists():
                            return Response(
                                {'error': 'Ce collaborateur est déjà lié à ce compte.'},
                                status=status.HTTP_400_BAD_REQUEST,
                            )
                        invitation = CollaboratorInvitation.objects.filter(
                            main_account=firm,
                            user=user,
                        ).first()
                    if invitation and invitation.accepted_at is not None:
                        return Response(
                            {'error': 'Ce collaborateur est déjà lié à ce compte.'},
                            status=status.HTTP_400_BAD_REQUEST,
                        )
                    if user and not invitation and user.has_usable_password():
                        return Response(
                            {'error': 'Cette adresse possède déjà un compte. Utilisez son mot de passe.'},
                            status=status.HTTP_400_BAD_REQUEST,
                        )

                    if not user:
                        username = email.split('@')[0]
                        suffix = 1
                        base_username = username
                        while CustomUser.objects.filter(username=username).exists():
                            username = f'{base_username}{suffix}'
                            suffix += 1
                        user = CustomUser.objects.create(
                            email=email,
                            username=username,
                            account_type=CustomUser.AccountType.COLLABORATOR,
                        )

                    temporary_password = generate_temporary_password()
                    user.set_password(temporary_password)
                    user.save(update_fields=['password'])
                    invitation, created = CollaboratorInvitation.objects.get_or_create(
                        main_account=firm,
                        user=user,
                        defaults={'role': role},
                    )
                    if not created:
                        invitation.role = role
                        invitation.save(update_fields=['role'])
                    send_invitation_email(user, temporary_password)

                response_serializer = CollaboratorInvitationSerializer(invitation)
                return Response(response_serializer.data, status=status.HTTP_201_CREATED)
            except IntegrityError:
                return Response(
                    {"error": "Ce collaborateur est déjà invité pour ce compte."},
                    status=status.HTTP_400_BAD_REQUEST
                )

        # Si l'email n'est pas valide ou manquant
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    def get(self, request):
        user = request.user
        
        collab_data = []

        # 1. Cas : L'utilisateur connecté est un INVITÉ (Collaborateur)
        if hasattr(user, 'collaborator_profile'):
            main_account = user.collaborator_profile.main_account
            
            # Collaborateurs acceptés
            peers = Collaborator.objects.filter(
                main_account=main_account
            ).exclude(user=user).select_related('user')
            collab_data = CollaboratorSerializer(peers, many=True).data
            
            # Ajouter le compte principal (le propriétaire)
            collab_data.append(get_owner_data(main_account))
            
            # Invitations en attente
            collab_data.extend(get_invitations_data(main_account))
            
        # 2. Cas : L'utilisateur connecté est le COMPTE PRINCIPAL
        else:
            # Collaborateurs acceptés
            collaborators = Collaborator.objects.filter(
                main_account=user
            ).select_related('user')
            collab_data = CollaboratorSerializer(collaborators, many=True).data
            
            # Invitations en attente
            collab_data.extend(get_invitations_data(user))
            
        # Trier par date de création (décroissant)
        collab_data.sort(key=lambda x: x.get('created_at', ''), reverse=True)

        paginator = PageNumberPagination()
        paginator.page_size = 12
        paginator.page_size_query_param = 'page_size'
        paginator.max_page_size = 100
        page = paginator.paginate_queryset(collab_data, request)
        return paginator.get_paginated_response(page)

    def delete(self, request):
        if not is_firm_admin(request.user):
            return Response(
                {"error": "Action réservée aux administrateurs du cabinet."},
                status=status.HTTP_403_FORBIDDEN,
            )

        # On peut récupérer l'email depuis le corps de la requête (data) ou l'URL (query_params)
        email = request.data.get('email') or request.query_params.get('email')

        if not email:
            return Response(
                {"error": "L'email du collaborateur est requis pour la suppression."},
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            firm = get_user_firm(request.user)
            # 1. On cherche l'utilisateur à supprimer
            user_to_delete = CustomUser.objects.get(email__iexact=email)

            if user_to_delete.id == firm.id or user_to_delete.id == request.user.id:
                return Response(
                    {"error": "Vous ne pouvez pas supprimer ce compte."},
                    status=status.HTTP_403_FORBIDDEN,
                )

            # 2. Sécurité : On vérifie si le collaborateur appartient bien au cabinet
            is_collaborator = Collaborator.objects.filter(
                main_account=firm,
                user=user_to_delete
            ).exists()

            is_invited = CollaboratorInvitation.objects.filter(
                main_account=firm,
                user=user_to_delete
            ).exists()

            # Si l'utilisateur n'est ni un collaborateur actif ni un invité de ce cabinet
            if not is_collaborator and not is_invited:
                return Response(
                    {"error": "Vous n'avez pas l'autorisation de supprimer ce compte."},
                    status=status.HTTP_403_FORBIDDEN
                )

            # 3. Tout est bon, on supprime le CustomUser. 
            # Grâce au on_delete=models.CASCADE, cela supprimera aussi le Collaborator et les Invitations.
            user_to_delete.delete()

            return Response(
                {"message": "Le collaborateur a été supprimé avec succès."},
                status=status.HTTP_200_OK
            )

        except CustomUser.DoesNotExist:
            return Response(
                {"error": "Utilisateur introuvable."},
                status=status.HTTP_404_NOT_FOUND
            )


class CollaboratorRoleView(APIView):
    """Permet à un administrateur (propriétaire ou admin) de modifier le rôle d'un collaborateur."""

    permission_classes = [IsAuthenticated]

    def patch(self, request, member_id):
        if not is_firm_admin(request.user):
            return Response(
                {"error": "Action réservée aux administrateurs du cabinet."},
                status=status.HTTP_403_FORBIDDEN,
            )

        new_role = request.data.get("role")
        if new_role not in Collaborator.Roles.values:
            return Response(
                {"error": "Rôle invalide."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        firm = get_user_firm(request.user)
        collaborator = (
            Collaborator.objects
            .select_related('user')
            .filter(id=member_id, main_account=firm)
            .first()
        )
        if collaborator:
            if collaborator.user_id == request.user.id:
                return Response(
                    {"error": "Vous ne pouvez pas modifier votre propre rôle."},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            collaborator.role = new_role
            collaborator.save(update_fields=['role'])
            CollaboratorInvitation.objects.filter(
                main_account=firm,
                user=collaborator.user,
            ).update(role=new_role)
            return Response(CollaboratorSerializer(collaborator).data, status=status.HTTP_200_OK)

        invitation = (
            CollaboratorInvitation.objects
            .select_related('user')
            .filter(id=member_id, main_account=firm, accepted_at__isnull=True)
            .first()
        )
        if invitation:
            invitation.role = new_role
            invitation.save(update_fields=['role'])
            return Response(
                {
                    "id": str(invitation.id),
                    "main_account": str(invitation.main_account_id),
                    "role": invitation.role,
                    "status": "pending",
                    "email": invitation.user.email,
                },
                status=status.HTTP_200_OK,
            )

        return Response(
            {"error": "Collaborateur introuvable."},
            status=status.HTTP_404_NOT_FOUND,
        )

class CollaboratorCodeView(APIView):

    permission_classes = [AllowAny] # Permet à un utilisateur non connecté de valider son code
    throttle_scope = 'auth_code'

    def get(self, request):
        if not request.user or not request.user.is_authenticated:
            return Response(
                {"error": "Authentification requise."},
                status=status.HTTP_401_UNAUTHORIZED,
            )
        activation_codes = ActivationCode.objects.filter(user=request.user)
        serializer = ActivationCodeSerializer(activation_codes, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)

    def post(self, request):
        # 1. Récupérer le code envoyé par le frontend (ton composant Vue.js)
        code_saisi = request.data.get('code')

        if not code_saisi:
            return Response(
                {"error": "Veuillez fournir un code d'activation."},
                status=status.HTTP_400_BAD_REQUEST
            )

        # 2. Chercher ce code dans la base de données
        activation = ActivationCode.objects.filter(code=code_saisi).first()

        # 3. Vérifier que le code existe bien
        if not activation:
            return Response(
                {"error": "Code invalide ou inexistant."},
                status=status.HTTP_400_BAD_REQUEST
            )

        # 4. Vérifier que le code n'a pas déjà été utilisé
        if activation.is_used:
            return Response(
                {"error": "Ce code a déjà été utilisé."},
                status=status.HTTP_400_BAD_REQUEST
            )

        # 5. Vérifier que le code n'est pas expiré (en comparant avec expires_at)[cite: 1]
        if timezone.now() > activation.expires_at:
            return Response(
                {"error": "Ce code a expiré. Veuillez demander un nouveau code."},
                status=status.HTTP_400_BAD_REQUEST
            )

        # 6. Le code est valide ! On le marque comme utilisé.
        activation.is_used = True
        activation.save()

        # 7. (Optionnel) Tu peux renvoyer l'ID de l'utilisateur ou un jeton temporaire
        # pour permettre à ton frontend de l'identifier lors de la création de son mot de passe.
        return Response({
            "message": "Code validé avec succès.",
            "user_id": activation.user.id,
            "email": activation.user.email
        }, status=status.HTTP_200_OK)


class OnboardingStatusView(APIView):
    """Enregistre la complétion (ou le passage) du tutoriel de bienvenue et avancé."""

    permission_classes = [IsAuthenticated]

    def post(self, request):
        track = request.data.get('track', 'basic')
        user = request.user
        if track == 'advanced':
            user.has_completed_advanced_onboarding = True
            user.save(update_fields=['has_completed_advanced_onboarding'])
        else:
            user.has_completed_onboarding = True
            user.save(update_fields=['has_completed_onboarding'])

        return Response(
            {
                "has_completed_onboarding": user.has_completed_onboarding,
                "has_completed_advanced_onboarding": user.has_completed_advanced_onboarding,
            },
            status=status.HTTP_200_OK,
        )

class OnboardingTourView(APIView):

    permission_classes = [IsAuthenticated]

    def post(self, request):

        profile = request.user
        profile.has_completed_tour = True
        profile.save(update_fields=['has_completed_tour'])
        return Response({"has_completed_tour": True}, status=status.HTTP_200_OK)

class TokenExchangeView(APIView):
    permission_classes = [AllowAny]
    # Si tu veux un throttle dédié, ajoute 'auth_token' dans DEFAULT_THROTTLE_RATES avant d'activer :
    # throttle_scope = 'auth_token'

    def post(self, request):
        serializer = TokenExchangeSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data 

        try:
            user = consume_auth_code(
                code=data['code'],
                code_verifier=data['code_verifier'],
                redirect_uri=data['redirect_uri'],
            )
        except ValueError as exc:
            return Response({'error': str(exc)}, status=status.HTTP_400_BAD_REQUEST)

        refresh = RefreshToken.for_user(user)
        return Response(
            {
                'refresh': str(refresh),
                'access': str(refresh.access_token),
                'user': CustomUserSerializer(user).data,
            },
            status=status.HTTP_200_OK,
        )
        