from django.contrib.auth.password_validation import validate_password as django_validate_password
from django.core.exceptions import ValidationError as DjangoValidationError
from rest_framework import serializers

from .models import ActivationCode, Collaborator, CollaboratorInvitation, CustomUser
from .permissions import can_edit_firm, get_user_role, is_firm_admin
from .utils import ALLOWED_REDIRECT_URIS


class SimpleUserSerializer(serializers.ModelSerializer):
    class Meta:
        model = CustomUser
        fields = ['id', 'username', 'email', 'first_name', 'last_name']


class CustomUserSerializer(serializers.ModelSerializer):
    role = serializers.SerializerMethodField()
    is_firm_owner = serializers.SerializerMethodField()
    can_manage_collaborators = serializers.SerializerMethodField()
    can_edit = serializers.SerializerMethodField()

    class Meta:
        model = CustomUser
        fields = [
            'id',
            'username',
            'email',
            'first_name',
            'last_name',
            'account_type',
            'email_verified',
            'has_changed_password',
            'has_completed_onboarding',
            'has_completed_advanced_onboarding',
            'role',
            'is_firm_owner',
            'can_manage_collaborators',
            'can_edit',
            'password',
            'has_completed_tour',
        ]
        read_only_fields = [
            'id',
            'account_type',
            'email_verified',
            'has_changed_password',
            'has_completed_onboarding',
            'has_completed_advanced_onboarding',
            'role',
            'is_firm_owner',
            'can_manage_collaborators',
            'can_edit',
        ]
        extra_kwargs = {
            'password': {'write_only': True},
            'email': {'required': True, 'allow_blank': False},
        }

    def get_role(self, obj):
        return get_user_role(obj)

    def get_is_firm_owner(self, obj):
        return get_user_role(obj) == 'owner'

    def get_can_manage_collaborators(self, obj):
        return is_firm_admin(obj)

    def get_can_edit(self, obj):
        return can_edit_firm(obj)

    def validate_email(self, value):
        email = value.strip().lower()
        qs = CustomUser.objects.filter(email__iexact=email)
        if self.instance is not None:
            qs = qs.exclude(pk=self.instance.pk)
        if qs.exists():
            raise serializers.ValidationError("Cet email est déjà utilisé.")
        return email

    def validate_password(self, value):
        try:
            django_validate_password(value, self.instance)
        except DjangoValidationError as err:
            raise serializers.ValidationError(list(err.messages))
        return value

    def create(self, validated_data):
        validated_data['account_type'] = CustomUser.AccountType.FIRM
        validated_data['email_verified'] = False
        return CustomUser.objects.create_user(**validated_data)

    def update(self, instance, validated_data):
        validated_data.pop('account_type', None)
        validated_data.pop('email_verified', None)
        validated_data.pop('has_changed_password', None)
        validated_data.pop('has_completed_onboarding', None)
        validated_data.pop('has_completed_advanced_onboarding', None)
        password = validated_data.pop('password', None)

        for attr, value in validated_data.items():
            setattr(instance, attr, value)

        if password:
            instance.set_password(password)
            instance.has_changed_password = True

        instance.save()
        return instance


class PKCEParamsSerializer(serializers.Serializer):
    code_challenge = serializers.CharField(required=False, allow_blank=True, allow_null=True)
    state = serializers.CharField(required=False, allow_blank=True, allow_null=True)
    redirect_uri = serializers.CharField(required=False, allow_blank=True, allow_null=True)

    def validate(self, attrs):
        code_challenge = (attrs.get('code_challenge') or '').strip() or None
        state = (attrs.get('state') or '').strip() or None
        redirect_uri = (attrs.get('redirect_uri') or '').strip() or None

        pkce_fields = (code_challenge, state, redirect_uri)
        if any(pkce_fields) and not all(pkce_fields):
            raise serializers.ValidationError("Paramètres PKCE incomplets.")
        if redirect_uri and redirect_uri not in ALLOWED_REDIRECT_URIS:
            raise serializers.ValidationError({'redirect_uri': "redirect_uri non autorisée."})

        attrs['code_challenge'] = code_challenge
        attrs['state'] = state
        attrs['redirect_uri'] = redirect_uri
        return attrs


class TokenExchangeSerializer(serializers.Serializer):
    code = serializers.CharField()
    code_verifier = serializers.CharField()
    redirect_uri = serializers.CharField()


class CollaboratorSerializer(serializers.ModelSerializer):
    user = SimpleUserSerializer(read_only=True)
    email = serializers.EmailField(write_only=True)
    status = serializers.SerializerMethodField()

    class Meta:
        model = Collaborator
        fields = [
            'id',
            'main_account',
            'role',
            'user',
            'email',
            'status',
            'created_at',
        ]
        read_only_fields = ['main_account']

    def get_status(self, obj):
        if obj.user.has_usable_password():
            return 'accepted'
        return 'pending'


class CollaboratorInvitationSerializer(serializers.ModelSerializer):
    email = serializers.EmailField(source='user.email', read_only=True)

    class Meta:
        model = CollaboratorInvitation
        fields = [
            'id',
            'main_account',
            'email',
            'role',
            'created_at',
        ]
        read_only_fields = fields


class ActivationCodeSerializer(serializers.ModelSerializer):
    user = SimpleUserSerializer(read_only=True)

    class Meta:
        model = ActivationCode
        fields = [
            'id',
            'user',
            'code',
            'is_used',
            'created_at',
            'updated_at',
            'expires_at',
        ]
        read_only_fields = ['id']