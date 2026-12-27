import secrets
import string
import base64
import hashlib
import hmac
from django.db import transaction
from django.core.mail import EmailMessage
from django.conf import settings
from datetime import timedelta
from django.utils import timezone
from django.template.loader import render_to_string
from urllib.parse import urlencode

def generate_activation_code(user):

    alphabet = string.ascii_letters + string.digits
    short_token = ''.join(secrets.choice(alphabet) for _ in range(6))

    expires_at = timezone.now() + timedelta(hours=1)

    from .models import ActivationCode

    ActivationCode.objects.filter(user=user).delete()
    ActivationCode.objects.create(
        user=user,
        code=short_token,
        expires_at=expires_at
    )

    return short_token

def generate_temporary_password():
    alphabet = string.ascii_letters + string.digits + '-_'
    return ''.join(secrets.choice(alphabet) for _ in range(14))


def send_invitation_email(user, temporary_password):

    subject = 'Vos identifiants Docsira'

    context = {
        'user': user,
        'temporary_password': temporary_password,
    }

    html_content = render_to_string('activation_code.html', context)

    email = EmailMessage(
        subject,
        html_content,
        settings.DEFAULT_FROM_EMAIL,
        [user.email]
    )
    email.content_subtype = "html"
    email.send()


def get_invitations_data(main_account):
    from .models import CollaboratorInvitation
    inv_data = []
    invitations = CollaboratorInvitation.objects.filter(
        main_account=main_account, 
        accepted_at__isnull=True
    ).select_related('user')
    for i in invitations:
        inv_data.append({
            'id': str(i.id),
            'main_account': str(i.main_account_id),
            'role': i.role,
            'user': {
                'id': str(i.user.id),
                'username': i.user.username,
                'email': i.user.email,
                'first_name': i.user.first_name,
                'last_name': i.user.last_name,
            },
            'status': 'pending',
            'created_at': i.created_at.isoformat() if i.created_at else None
        })
    return inv_data


def get_owner_data(main_account):
    return {
        'id': f"main_{main_account.id}",
        'main_account': str(main_account.id),
        'role': 'owner',
        'is_owner': True,
        'user': {
            'id': str(main_account.id),
            'username': main_account.username,
            'email': main_account.email,
            'first_name': main_account.first_name,
            'last_name': main_account.last_name,
        },
        'status': 'accepted',
        'created_at': main_account.date_joined.isoformat() if main_account.date_joined else None
    }

ALLOWED_REDIRECT_URIS = {"kajate://auth/callback"}


def build_desktop_redirect(user, code_challenge: str, state: str, redirect_uri: str) -> str:
    if redirect_uri not in ALLOWED_REDIRECT_URIS:
        raise ValueError("redirect_uri non autorisée")
    if not code_challenge or not state:
        raise ValueError("code_challenge et state sont requis")

    from .models import AuthCode

    # Nettoie les codes déjà expirés sans perturber une connexion en cours
    AuthCode.objects.filter(expires_at__lt=timezone.now()).delete()

    code = secrets.token_urlsafe(32)
    AuthCode.objects.create(
        code=code,
        user=user,
        code_challenge=code_challenge,
        redirect_uri=redirect_uri,
        expires_at=timezone.now() + timedelta(seconds=60),
    )
    query = urlencode({"code": code, "state": state})
    return f"{redirect_uri}?{query}"


def consume_auth_code(code: str, code_verifier: str, redirect_uri: str):
    """Vérifie et consomme un code PKCE de façon atomique, puis renvoie l'utilisateur."""
    if not code or not code_verifier or redirect_uri not in ALLOWED_REDIRECT_URIS:
        raise ValueError("Paramètres PKCE invalides")

    try:
        digest = hashlib.sha256(code_verifier.encode("ascii")).digest()
    except UnicodeEncodeError as exc:
        raise ValueError("code_verifier invalide") from exc

    computed_challenge = base64.urlsafe_b64encode(digest).rstrip(b"=").decode("ascii")

    from .models import AuthCode

    with transaction.atomic():
        auth_code = (
            AuthCode.objects.select_for_update()
            .select_related("user")
            .filter(code=code)
            .first()
        )
        if not auth_code:
            raise ValueError("Code d'autorisation invalide")
        if auth_code.used_at is not None:
            raise ValueError("Code d'autorisation déjà utilisé")
        if auth_code.expires_at <= timezone.now():
            raise ValueError("Code d'autorisation expiré")
        if auth_code.redirect_uri != redirect_uri:
            raise ValueError("redirect_uri ne correspond pas")
        if not hmac.compare_digest(computed_challenge, auth_code.code_challenge):
            raise ValueError("code_verifier invalide")

        auth_code.used_at = timezone.now()
        auth_code.save(update_fields=["used_at"])
        return auth_code.user