import logging

from django.http import Http404, JsonResponse
from rest_framework import exceptions
from rest_framework.response import Response

logger = logging.getLogger(__name__)


class APIError(Exception):
    """Business-rule error rendered in the standard error envelope."""

    def __init__(self, status_code, code, message, details=None):
        super().__init__(message)
        self.status_code = status_code
        self.code = code
        self.message = message
        self.details = details


def _body(code, message, details=None):
    body = {"error": {"code": code, "message": message}}
    if details is not None:
        body["error"]["details"] = details
    return body


def error_response(status_code, code, message, details=None):
    return Response(_body(code, message, details), status=status_code)


def exception_handler(exc, context):
    if isinstance(exc, APIError):
        return error_response(exc.status_code, exc.code, exc.message, exc.details)
    if isinstance(exc, exceptions.ValidationError):
        return error_response(400, "VALIDATION_ERROR", "The request data is invalid.", exc.detail)
    if isinstance(exc, (exceptions.NotAuthenticated, exceptions.AuthenticationFailed)):
        resp = error_response(401, "UNAUTHENTICATED", "Authentication is required or the token is invalid.")
        resp["WWW-Authenticate"] = "Bearer"
        return resp
    if isinstance(exc, exceptions.PermissionDenied):
        return error_response(403, "FORBIDDEN", "You do not have permission to perform this action.")
    if isinstance(exc, (Http404, exceptions.NotFound)):
        return error_response(404, "NOT_FOUND", "The requested resource was not found.")
    if isinstance(exc, exceptions.Throttled):
        return error_response(429, "RATE_LIMITED", "Too many attempts. Please try again later.")
    if isinstance(exc, exceptions.MethodNotAllowed):
        return error_response(405, "METHOD_NOT_ALLOWED", "Method not allowed.")
    if isinstance(exc, exceptions.ParseError):
        return error_response(400, "MALFORMED_REQUEST", "Malformed JSON request body.")
    if isinstance(exc, exceptions.UnsupportedMediaType):
        return error_response(415, "UNSUPPORTED_MEDIA_TYPE", "Use Content-Type: application/json.")
    if isinstance(exc, exceptions.APIException):
        return error_response(exc.status_code, "ERROR", str(exc.detail))

    # Unexpected failure: log (no request body) and hide internals from the client.
    logger.error("Unhandled exception", exc_info=exc)
    return error_response(500, "INTERNAL_ERROR", "An unexpected error occurred.")


def not_found(request, exception=None):
    return JsonResponse(_body("NOT_FOUND", "The requested resource was not found."), status=404)


def server_error(request):
    return JsonResponse(_body("INTERNAL_ERROR", "An unexpected error occurred."), status=500)
