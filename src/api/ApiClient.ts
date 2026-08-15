import { APIRequestContext, APIResponse } from '@playwright/test';
import { endpoints, LoginResponse, Product } from './endpoints';

/**
 * Thin wrapper around Playwright's APIRequestContext for the ecom backend.
 *
 * Auth quirk (verified by intercepting the real Angular HttpClient calls,
 * not guessed): the backend expects the raw JWT in the `Authorization`
 * header with NO "Bearer " prefix. Sending "Bearer <token>" returns
 * a 401 "Session Timeout" from this particular backend.
 */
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
    return this.request.post(endpoints.register, { data: payload });
  }

  async login(userEmail: string, userPassword: string): Promise<LoginResponse> {
    const res = await this.request.post(endpoints.login, {
      data: { userEmail, userPassword },
    });
    if (!res.ok()) {
      throw new Error(`Login failed: ${res.status()} ${await res.text()}`);
    }
    const body = (await res.json()) as LoginResponse;
    this.token = body.token;
    this.userId = body.userId;
    return body;
  }

  getUserId(): string {
    if (!this.userId) throw new Error('Not logged in yet.');
    return this.userId;
  }

  async getAllProducts(): Promise<Product[]> {
    const res = await this.request.post(endpoints.getAllProducts, {
      headers: this.authHeaders(),
      data: {},
    });
    const body = await res.json();
    return body.data as Product[];
  }

  async getCartCount(userId = this.getUserId()): Promise<number> {
    const res = await this.request.get(endpoints.getCartCount(userId), {
      headers: this.authHeaders(),
    });
    const body = await res.json();
    return body.cartCount ?? body.count ?? 0;
  }

  async addToCart(product: Product, userId = this.getUserId()): Promise<APIResponse> {
    return this.request.post(endpoints.addToCart, {
      headers: this.authHeaders(),
      data: { _id: userId, product },
    });
  }

  async getCartProducts(userId = this.getUserId()): Promise<Product[]> {
    const res = await this.request.get(endpoints.getCartProducts(userId), {
      headers: this.authHeaders(),
    });
    const body = await res.json();
    return body.products as Product[];
  }

  async removeFromCart(productId: string, userId = this.getUserId()): Promise<APIResponse> {
    return this.request.delete(endpoints.removeFromCart(userId, productId), {
      headers: this.authHeaders(),
    });
  }

  async createOrder(
    orders: Array<{ country: string; productOrderedId: string }>
  ): Promise<APIResponse> {
    return this.request.post(endpoints.createOrder, {
      headers: this.authHeaders(),
      data: { orders },
    });
  }

  async getOrderDetails(orderId: string): Promise<APIResponse> {
    return this.request.get(endpoints.getOrderDetails(orderId), {
      headers: this.authHeaders(),
    });
  }
}
