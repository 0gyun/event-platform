import { AuthError } from "./auth";
import { OrderError } from "./orders";

export function jsonError(error: unknown) {
  if (error instanceof AuthError) {
    return Response.json(
      { error: { code: error.code, message: error.message, details: error.details } },
      { status: error.status },
    );
  }
  if (error instanceof OrderError) {
    return Response.json(
      { error: { code: error.code, message: error.message, details: error.details } },
      { status: error.status },
    );
  }
  console.error(error);
  return Response.json(
    { error: { code: "internal_error", message: "internal server error" } },
    { status: 500 },
  );
}

export function unauthorized() {
  return Response.json(
    { error: { code: "unauthorized", message: "login required" } },
    { status: 401 },
  );
}

export function notFound(what = "resource") {
  return Response.json(
    { error: { code: "not_found", message: `${what} not found` } },
    { status: 404 },
  );
}
