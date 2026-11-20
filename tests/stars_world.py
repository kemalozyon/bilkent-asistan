"""Sahte STARS + Keycloak (httpx.MockTransport). Değerler uydurmadır."""

from __future__ import annotations

from urllib.parse import parse_qs, urlsplit

import httpx

from bilkent_asistan.connectors.stars_client import make_stars_http_client

STARS = "https://stars.example.test"
SIGNIN_HOST = "signin.example.test"
LOGIN_FORM = ('<html><head><title>Sign in to Bilkent</title></head><body>'
              '<form id="kc-form-login" method="post" action="/auth/login">'
              '<input name="username"><input name="password" type="password"></form></body></html>')
SRS_COOKIE = "SRSSESSID"
SSO_COOKIE = "KEYCLOAK_SESSION"


class FakeStars:
    """`/srs/...` sayfaları geçerli SRSSESSID ister; yoksa SSO'ya yönlendirir.

    SSO çerezi geçerliyse Keycloak `?code=` ile STARS'a geri yollar ve STARS yeni
    oturum çerezi verir (şifre/kod girilmeden). Değilse giriş formu döner.
    """

    def __init__(self, pages: dict[str, str] | None = None, *, valid_session: str = "s-1",
                 valid_sso: str | None = None) -> None:
        self.pages = pages or {"/srs/": "<html><title>STARS</title><table></table></html>"}
        self.valid_session = valid_session
        self.valid_sso = valid_sso
        self.requests: list[httpx.Request] = []
        self.issued = 0

    def handler(self, request: httpx.Request) -> httpx.Response:
        self.requests.append(request)
        assert request.method == "GET", "STARS istemcisi yalnızca GET yapar"
        url = request.url
        cookies = _cookies(request)
        if url.host == SIGNIN_HOST:
            if self.valid_sso and cookies.get(SSO_COOKIE) == self.valid_sso:
                back = parse_qs(url.query.decode()).get("redirect_uri", [f"{STARS}/srs/"])[0]
                return httpx.Response(302, headers={"location": f"{back}?code=abc&state=x"})
            return httpx.Response(200, text=LOGIN_FORM)
        if url.host != urlsplit(STARS).hostname:
            return httpx.Response(404)
        if "code" in parse_qs(url.query.decode()):
            self.issued += 1
            self.valid_session = f"s-new-{self.issued}"
            return httpx.Response(302, headers={
                "location": f"{STARS}{url.path}",
                "set-cookie": f"{SRS_COOKIE}={self.valid_session}; Path=/; Secure; HttpOnly"})
        if cookies.get(SRS_COOKIE) != self.valid_session:
            return httpx.Response(302, headers={
                "location": f"https://{SIGNIN_HOST}/auth?client_id=srs&redirect_uri={STARS}{url.path}"})
        page = self.pages.get(url.path)
        if page is None:
            return httpx.Response(404, text="yok")
        return httpx.Response(200, text=page)

    def http(self, cookies: httpx.Cookies | None = None) -> httpx.Client:
        return make_stars_http_client(cookies, transport=httpx.MockTransport(self.handler))


def _cookies(request: httpx.Request) -> dict[str, str]:
    raw = request.headers.get("cookie", "")
    out = {}
    for part in raw.split(";"):
        if "=" in part:
            k, v = part.strip().split("=", 1)
            out[k] = v
    return out


def state(srs: str | None = "s-1", sso: str | None = None, expires: float = -1) -> dict:
    cookies = []
    if srs is not None:
        cookies.append({"name": SRS_COOKIE, "value": srs, "domain": urlsplit(STARS).hostname, "path": "/",
                        "expires": expires, "httpOnly": True, "secure": True, "sameSite": "Lax"})
    if sso is not None:
        cookies.append({"name": SSO_COOKIE, "value": sso, "domain": SIGNIN_HOST, "path": "/",
                        "expires": expires, "httpOnly": True, "secure": True, "sameSite": "None"})
    return {"cookies": cookies, "origins": []}
