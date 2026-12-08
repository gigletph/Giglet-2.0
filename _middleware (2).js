import { corsOptionsResponse, withCors } from "../_cors.js";

export async function onRequest({ request, next }) {
  if (request.method === "OPTIONS") {
    return corsOptionsResponse(request);
  }
  try {
    const response = await next();
    return withCors(response, request);
  } catch (err) {
    const errRes = Response.json({ error: err?.message || "Server error" }, { status: 500 });
    return withCors(errRes, request);
  }
}
