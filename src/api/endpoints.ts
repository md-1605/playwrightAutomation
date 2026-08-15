/**
 * All backend routes are relative to config.apiBaseUrl (https://rahulshettyacademy.com/api/ecom).
 * Verified directly against the live app's network traffic and minified bundle — not guessed.
 */
export const endpoints = {
  login: '/auth/login',
  register: '/auth/register',
  getAllProducts: '/product/get-all-products',
  getCartCount: (userId: string) => `/user/get-cart-count/${userId}`,
  getCartProducts: (userId: string) => `/user/get-cart-products/${userId}`,
  addToCart: '/user/add-to-cart',
  removeFromCart: (userId: string, productId: string) =>
    `/user/remove-from-cart/${userId}/${productId}`,
  createOrder: '/order/create-order',
  getOrderDetails: (orderId: string) => `/order/get-orders-details?id=${orderId}`,
};

export interface Product {
  _id: string;
  productName: string;
  productCategory: string;
  productSubCategory: string;
  productPrice: number;
  productDescription: string;
  productImage: string;
  productRating: string;
  productTotalOrders: string;
  productStatus: boolean;
  productFor: string;
  productAddedBy: string;
}

export interface LoginResponse {
  message: string;
  token: string;
  userId: string;
}
