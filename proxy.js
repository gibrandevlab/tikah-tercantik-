import { NextResponse } from "next/server";
import { COOKIE_NAME, verifySessionToken } from "./lib/session";

export function proxy(request) {
  const pathname = request.nextUrl.pathname;
  if (pathname === "/login.html" || pathname === "/api/login") {
    return NextResponse.next();
  }

  const secret = process.env.SESSION_SECRET;
  const token = request.cookies.get(COOKIE_NAME)?.value;
  if (secret && verifySessionToken(token, secret)) {
    return NextResponse.next();
  }

  const loginUrl = request.nextUrl.clone();
  loginUrl.pathname = "/login.html";
  loginUrl.search = "";
  return NextResponse.redirect(loginUrl);
}
