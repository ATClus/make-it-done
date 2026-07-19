from rest_framework import status, viewsets
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView

from core.models import Category, Task, TaskStatus
from core.permissions import IsTaskOwner
from core.serializers import (
    CategorySerializer,
    LoginSerializer,
    RegisterSerializer,
    TaskSerializer,
    TaskStatusSerializer,
    UserSerializer,
)


class RegisterView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = RegisterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        refresh = RefreshToken.for_user(user)
        return Response(
            {
                "user": UserSerializer(user).data,
                "access": str(refresh.access_token),
                "refresh": str(refresh),
            },
            status=status.HTTP_201_CREATED,
        )


class LoginView(TokenObtainPairView):
    permission_classes = [AllowAny]
    serializer_class = LoginSerializer


class RefreshView(TokenRefreshView):
    permission_classes = [AllowAny]


class TaskStatusViewSet(viewsets.ReadOnlyModelViewSet):
    """Lista status disponíveis (in_progress, pending, done) para montar o CRUD de tarefas."""

    serializer_class = TaskStatusSerializer
    permission_classes = [IsAuthenticated]
    queryset = TaskStatus.objects.filter(is_active=True).order_by("name")


class CategoryViewSet(viewsets.ModelViewSet):
    """Categorias de categorias"""
    serializer_class = CategorySerializer
    permission_classes = [IsAuthenticated, IsTaskOwner]
    http_method_names = ["get", "post", "put", "patch", "delete", "head", "options"]

    def get_queryset(self):
        return Category.objects.filter(
            user=self.request.user,
            is_active=True,
        ).order_by("name")

    def perform_destroy(self, instance):
        Task.objects.filter(category=instance).update(category=None)
        instance.is_active = False
        instance.save(update_fields=["is_active", "updated_at"])


class TaskViewSet(viewsets.ModelViewSet):
    serializer_class = TaskSerializer
    permission_classes = [IsAuthenticated, IsTaskOwner]
    http_method_names = ["get", "post", "put", "patch", "delete", "head", "options"]

    def get_queryset(self):
        return (
            Task.objects.filter(user=self.request.user, is_active=True)
            .select_related("status", "category")
            .order_by("-created_at")
        )

    def perform_destroy(self, instance):
        instance.is_active = False
        instance.save(update_fields=["is_active", "updated_at"])
