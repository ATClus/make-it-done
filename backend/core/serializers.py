from django.contrib.auth import get_user_model
from django.contrib.auth.password_validation import validate_password
from rest_framework import serializers
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer

from core.models import Category, Task, TaskShare, TaskStatus

User = get_user_model()


class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ("id", "username", "fullname", "email", "created_at")
        read_only_fields = fields


class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, min_length=8)

    class Meta:
        model = User
        fields = ("username", "fullname", "email", "password")

    def validate_password(self, value):
        validate_password(value)
        return value

    def create(self, validated_data):
        return User.objects.create_user(**validated_data)


class LoginSerializer(TokenObtainPairSerializer):
    @classmethod
    def get_token(cls, user):
        token = super().get_token(user)
        token["username"] = user.username
        return token

    def validate(self, attrs):
        data = super().validate(attrs)
        data["user"] = UserSerializer(self.user).data
        return data


class TaskStatusSerializer(serializers.ModelSerializer):
    class Meta:
        model = TaskStatus
        fields = ("id", "name", "description")
        read_only_fields = fields


class CategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = Category
        fields = (
            "id",
            "name",
            "description",
            "created_at",
            "updated_at",
        )
        read_only_fields = ("id", "created_at", "updated_at")

    def create(self, validated_data):
        validated_data["user"] = self.context["request"].user
        return super().create(validated_data)


class TaskSerializer(serializers.ModelSerializer):
    status_name = serializers.CharField(source="status.name", read_only=True)
    category_name = serializers.CharField(
        source="category.name",
        read_only=True,
        allow_null=True,
    )

    class Meta:
        model = Task
        fields = (
            "id",
            "title",
            "description",
            "status",
            "status_name",
            "category",
            "category_name",
            "due_date",
            "is_shared",
            "created_at",
            "updated_at",
        )
        read_only_fields = (
            "id",
            "status_name",
            "category_name",
            "is_shared",
            "created_at",
            "updated_at",
        )

    def validate_category(self, category):
        if category is None:
            return category

        request = self.context["request"]
        if category.user_id != request.user.id or not category.is_active:
            raise serializers.ValidationError(
                "Categoria inválida ou não pertence ao usuário."
            )
        return category

    def validate_status(self, status):
        if not status.is_active:
            raise serializers.ValidationError("Status inválido.")
        return status

    def create(self, validated_data):
        validated_data["user"] = self.context["request"].user
        return super().create(validated_data)


class TaskShareSerializer(serializers.ModelSerializer):
    email = serializers.EmailField(write_only=True)
    user_email = serializers.EmailField(source="user.email", read_only=True)
    user_username = serializers.CharField(source="user.username", read_only=True)

    class Meta:
        model = TaskShare
        fields = (
            "id",
            "email",
            "user_email",
            "user_username",
            "permission",
            "created_at",
            "updated_at",
        )
        read_only_fields = (
            "id",
            "user_email",
            "user_username",
            "created_at",
            "updated_at",
        )

    def validate(self, attrs):
        request = self.context["request"]
        task = self.context["task"]
        email = attrs.pop("email")

        if email.lower() == request.user.email.lower():
            raise serializers.ValidationError(
                {"email": "Não é possível compartilhar a tarefa consigo mesmo."}
            )

        try:
            shared_user = User.objects.get(email__iexact=email)
        except User.DoesNotExist as exc:
            raise serializers.ValidationError(
                {"email": "Usuário com este e-mail não encontrado."}
            ) from exc

        if self.instance is None and TaskShare.objects.filter(
            task=task,
            user=shared_user,
            is_active=True,
        ).exists():
            raise serializers.ValidationError(
                {"email": "Esta tarefa já está compartilhada com este usuário."}
            )

        attrs["user"] = shared_user
        attrs["task"] = task
        return attrs

    def create(self, validated_data):
        share = super().create(validated_data)
        task = share.task
        if not task.is_shared:
            task.is_shared = True
            task.save(update_fields=["is_shared", "updated_at"])
        return share

    def update(self, instance, validated_data):
        validated_data.pop("user", None)
        validated_data.pop("task", None)
        return super().update(instance, validated_data)
