import { APIRequestContext, APIResponse } from '@playwright/test';
import { endpoints, LoginResponse, Product } from './endpoints';
import { config } from '@utils/config';

/**
 * Thin wrapper around Playwright's APIRequestContext for the ecom backend.
 *
 * Auth quirk (verified by intercepting the real Angular HttpClient calls,
 * not guessed): the backend expects the raw JWT in the `Authorization`
 * header with NO "Bearer " prefix. Sending "Bearer <token>" returns
 * a 401 "Session Timeout" from this particular backend.
 *
 * URL quirk (also confirmed live, by reading the real app's own network
 * traffic): every real endpoint lives under the `/api/ecom` prefix — e.g.
 * `https://rahulshettyacademy.com/api/ecom/user/get-cart-products/<id>`.
 * `endpoints.ts`'s paths (`/user/get-cart-products/<id>`, etc.) start with
 * a leading slash, and Playwright's `request.get('/foo', ...)` resolves a
 * leading-slash path against the request context's `baseURL` using normal
 * URL rules — which REPLACE the base's entire path rather than append to
 * it. So depending on `baseURL` alone (as this class originally did) means
 * the actual URL hit varies with whatever `baseURL` happens to be
 * configured on the caller's request context — fine when it's exactly
 * `config.apiBaseUrl` with no path to lose, silently broken otherwise (a
 * request context built for the "ui" project, or a fresh context that
 * doesn't set baseURL to the API host, ends up hitting the app's own SPA
 * shell instead of the API and getting HTML back). To make this
 * unambiguous, every request below is built as a full, absolute URL via
 * `apiUrl()`, so it's correct regardless of what `baseURL` (if any) the
 * request context passed to the constructor was configured with.
 */
function apiUrl(path: string): string {
  return `${config.apiBaseUrl}${path}`;
}

export class ApiClient {
  private token: string | null = null;
  private userId: string | null = null;

  constructor(private readonly request: APIRequestContext) {}

  private authHeaders(): Record<string, string> {
    if (!this.token) {
      throw new Error('ApiClient is not authenticated yet — call login() first.');
    }
    return { Authorization: this.token };
  }

  async register(payload: {
    firstName: string;
    lastName: string;
    userEmail: string;
    userPassword: string;
    userMobile: string;
  }): Promise<APIResponse> {
    return this.request.post(apiUrl(endpoints.register), { data: payload });
  }

  /**
   * Logs in and caches the auth token for subsequent calls.
   *
   * The live site occasionally answers a login POST with an HTML infra/debug
   * error page (observed in practice: a Laravel "Ignition" 405 page) instead
   * of its normal JSON response. Confirmed live that this isn't a URL/logic
   * bug in this client (the exact same request succeeds most of the time,
   * including several times immediately before the failure) — it reliably
   * shows up after a handful of logins against the shared test account in
   * quick succession (this suite alone fires one per API-driven fixture
   * call *and* one per real UI login within a matter of seconds), and once
   * triggered it kept failing identically for several seconds straight.
   * That pattern points to the shared demo backend momentarily rate/soft
   * limiting or misrouting requests for that account rather than rejecting
   * this specific request — so it's worth a longer, backed-off retry
   * instead of failing the test outright. Calling `res.json()` directly on
   * that HTML body would also throw a confusing "Unexpected token <" error
   * that hides what actually went wrong, which is why the body is read as
   * text and parsed manually here.
   *
   * A response that isn't valid JSON is treated as infra flakiness and
   * retried with exponential backoff; a response that *is* valid JSON but
   * non-2xx (wrong password, etc.) is a genuine rejection and fails
   * immediately, with no retry.
   */
  async login(
    userEmail: string,
    userPassword: string,
    maxAttempts = 5
  ): Promise<LoginResponse> {
    let lastError: Error = new Error('Login did not run');

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      const res = await this.request.post(apiUrl(endpoints.login), {
        data: { userEmail, userPassword },
      });
      const rawBody = await res.text();

      let parsed: unknown;
      try {
        parsed = JSON.parse(rawBody);
      } catch {
        // Not JSON at all — an HTML debug/error page or similar infra-level
        // response. Treat as transient and retry, backing off longer each
        // time (1s, 2s, 4s, 8s, capped) to give a rate/soft-limit window
        // time to actually clear rather than hammering it again instantly.
        lastError = new Error(
          `Login returned a non-JSON response (status ${res.status()}), likely a ` +
            `transient infra issue. Body started with: ${rawBody.slice(0, 200)}`
        );
        if (attempt < maxAttempts) {
          const backoffMs = Math.min(1000 * 2 ** (attempt - 1), 8000);
          await new Promise((resolve) => setTimeout(resolve, backoffMs));
          continue;
        }
        throw lastError;
      }

      if (!res.ok()) {
        // Well-formed JSON error from the real API — a genuine rejection
        // (bad credentials, etc.). Fail fast, don't retry.
        throw new Error(`Login failed: ${res.status()} ${JSON.stringify(parsed)}`);
      }

      const body = parsed as LoginResponse;
      this.token = body.token;
      this.userId = body.userId;
      return body;
    }

    throw lastError;
  }

  /**
   * Primes this client with an already-obtained token/userId instead of
   * calling login() to get one.
   *
   * Added after live runs showed that logging in via this API repeatedly
   * against the shared test account (even just once per test, even once
   * per worker) eventually triggers the same non-JSON "405" response
   * login() guards against — the account/backend appears to soft-limit
   * *this specific* API-driven login path specifically. A real UI login
   * through the app (LoginPage → Angular's own HttpClient) never showed
   * that failure once across many live runs, and it already stores the
   * resulting JWT client-side. Callers that already have a browser session
   * (see `clearCart` in pageFixtures.ts) should decode that token — with
   * `ApiClient.userIdFromToken` — and hand both to this method, rather than
   * spending another API login call establishing a second, redundant one.
   */
  useExistingSession(token: string, userId: string): void {
    this.token = token;
    this.userId = userId;
  }

  /**
   * Decodes the `_id` claim out of this backend's JWT without verifying its
   * signature — fine here since the token was just read back from our own
   * already-authenticated browser session, not accepted from an untrusted
   * source. Confirmed live: the app's token is a standard three-part JWT
   * whose payload includes `_id`, `userEmail`, `userMobile`, `iat`, `exp`.
   */
  static userIdFromToken(token: string): string {
    const payloadSegment = token.split('.')[1];
    if (!payloadSegment) {
      throw new Error('Not a valid JWT: missing payload segment.');
    }
    const json = Buffer.from(payloadSegment, 'base64').toString('utf-8');
    const payload = JSON.parse(json) as { _id?: string };
    if (!payload._id) {
      throw new Error('JWT payload did not contain an "_id" claim.');
    }
    return payload._id;
  }

  getUserId(): string {
    if (!this.userId) throw new Error('Not logged in yet.');
    return this.userId;
  }

  async getAllProducts(): Promise<Product[]> {
    const res = await this.request.post(apiUrl(endpoints.getAllProducts), {
      headers: this.authHeaders(),
      data: {},
    });
    const body = await res.json();
    return body.data as Product[];
  }

  async getCartCount(userId = this.getUserId()): Promise<number> {
    const res = await this.request.get(apiUrl(endpoints.getCartCount(userId)), {
      headers: this.authHeaders(),
    });
    const body = await res.json();
    return body.cartCount ?? body.count ?? 0;
  }

  async addToCart(product: Product, userId = this.getUserId()): Promise<APIResponse> {
    return this.request.post(apiUrl(endpoints.addToCart), {
      headers: this.authHeaders(),
      data: { _id: userId, product },
    });
  }

  async getCartProducts(userId = this.getUserId()): Promise<Product[]> {
    const res = await this.request.get(apiUrl(endpoints.getCartProducts(userId)), {
      headers: this.authHeaders(),
    });
    const body = await res.json();
    return body.products as Product[];
  }

  async removeFromCart(productId: string, userId = this.getUserId()): Promise<APIResponse> {
    return this.request.delete(apiUrl(endpoints.removeFromCart(userId, productId)), {
      headers: this.authHeaders(),
    });
  }

  async createOrder(
    orders: Array<{ country: string; productOrderedId: string }>
  ): Promise<APIResponse> {
    return this.request.post(apiUrl(endpoints.createOrder), {
      headers: this.authHeaders(),
      data: { orders },
    });
  }

  async getOrderDetails(orderId: string): Promise<APIResponse> {
    return this.request.get(apiUrl(endpoints.getOrderDetails(orderId)), {
      headers: this.authHeaders(),
    });
  }
}