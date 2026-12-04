from django.urls import include, path

handler404 = "api.errors.not_found"
handler500 = "api.errors.server_error"

urlpatterns = [
    path("api/v1/", include("api.urls")),
]
