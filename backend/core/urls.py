from django.urls import include, path
from rest_framework.routers import DefaultRouter

from core.views import (
    CategoryViewSet,
    InspireView,
    LoginView,
    RefreshView,
    RegisterView,
    TaskShareViewSet,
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
    path("inspire/", InspireView.as_view(), name="inspire"),
    path(
        "tasks/<uuid:task_pk>/shares/",
        TaskShareViewSet.as_view({"get": "list", "post": "create"}),
        name="task-shares-list",
    ),
    path(
        "tasks/<uuid:task_pk>/shares/<uuid:pk>/",
        TaskShareViewSet.as_view(
            {
                "get": "retrieve",
                "put": "update",
                "patch": "partial_update",
                "delete": "destroy",
            }
        ),
        name="task-shares-detail",
    ),
    path("", include(router.urls)),
]
