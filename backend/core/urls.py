from django.urls import include, path
from rest_framework.routers import DefaultRouter

from core.views import (
    CategoryViewSet,
    LoginView,
    RefreshView,
    RegisterView,
    TaskStatusViewSet,
    TaskViewSet,
)

router = DefaultRouter()
router.register("categories", CategoryViewSet, basename="category")
router.register("tasks", TaskViewSet, basename="task")
router.register("task-statuses", TaskStatusViewSet, basename="task-status")

urlpatterns = [
    path("auth/register/", RegisterView.as_view(), name="auth-register"),
    path("auth/login/", LoginView.as_view(), name="auth-login"),
    path("auth/refresh/", RefreshView.as_view(), name="auth-refresh"),
    path("", include(router.urls)),
]
