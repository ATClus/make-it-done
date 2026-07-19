from django.db.models import Q
from django.shortcuts import get_object_or_404
from rest_framework import status, viewsets
from rest_framework.exceptions import PermissionDenied
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView

from core.inspire import InspireAPIError, fetch_inspire_quote
from core.models import Category, Task, TaskShare, TaskStatus
from core.permissions import IsTaskOwner
from core.serializers import (
    CategorySerializer,
    LoginSerializer,
    RegisterSerializer,
    TaskSerializer,
    TaskShareSerializer,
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
    permission_classes = [IsAuthenticated]
    http_method_names = ["get", "post", "put", "patch", "delete", "head", "options"]

    def get_queryset(self):
        user = self.request.user
        return (
            Task.objects.filter(is_active=True)
            .filter(
                Q(user=user)
                | Q(taskshare__user=user, taskshare__is_active=True)
            )
            .select_related("status", "category")
            .distinct()
            .order_by("-created_at")
        )

    def _user_can_edit(self, task):
        if task.user_id == self.request.user.id:
            return True
        return TaskShare.objects.filter(
            task=task,
            user=self.request.user,
            is_active=True,
            permission=TaskShare.Permission.EDIT,
        ).exists()

    def perform_update(self, serializer):
        task = self.get_object()
        if not self._user_can_edit(task):
            raise PermissionDenied("Sem permissão para editar esta tarefa.")
        serializer.save()

    def perform_destroy(self, instance):
        if instance.user_id != self.request.user.id:
            raise PermissionDenied("Apenas o dono pode excluir a tarefa.")
        instance.is_active = False
        instance.save(update_fields=["is_active", "updated_at"])


class TaskShareViewSet(viewsets.ModelViewSet):
    serializer_class = TaskShareSerializer
    permission_classes = [IsAuthenticated]
    http_method_names = ["get", "post", "put", "patch", "delete", "head", "options"]

    def get_task(self):
        return get_object_or_404(
            Task,
            pk=self.kwargs["task_pk"],
            user=self.request.user,
            is_active=True,
        )

    def get_queryset(self):
        return (
            TaskShare.objects.filter(task=self.get_task(), is_active=True)
            .select_related("user")
            .order_by("-created_at")
        )

    def get_serializer_context(self):
        context = super().get_serializer_context()
        context["task"] = self.get_task()
        return context

    def perform_destroy(self, instance):
        instance.is_active = False
        instance.save(update_fields=["is_active", "updated_at"])
        task = instance.task
        if not TaskShare.objects.filter(task=task, is_active=True).exists():
            task.is_shared = False
            task.save(update_fields=["is_shared", "updated_at"])


class InspireView(APIView):
    """Proxy autenticado para API externa de citações (RF-07)."""

    permission_classes = [IsAuthenticated]

    def get(self, request):
        try:
            quote = fetch_inspire_quote()
        except InspireAPIError as exc:
            return Response(
                {"detail": str(exc)},
                status=status.HTTP_502_BAD_GATEWAY,
            )
        return Response(quote)
