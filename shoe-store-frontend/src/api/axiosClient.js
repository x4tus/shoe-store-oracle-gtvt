import axios from 'axios';

const SESSION_KEY = 'shoe_cart_session_id';
const TOKEN_KEY = 'shoe_access_token';

export function getOrCreateCartSessionId() {
  let sid = localStorage.getItem(SESSION_KEY);
  if (!sid) {
    sid = 'sess_' + Date.now().toString(36) + '_' + Math.random().toString(36).substring(2, 10);
    localStorage.setItem(SESSION_KEY, sid);
  }
  return sid;
}

export function resetCartSessionId() {
  const sid = 'sess_' + Date.now().toString(36) + '_' + Math.random().toString(36).substring(2, 10);
  localStorage.setItem(SESSION_KEY, sid);
  return sid;
}

const axiosClient = axios.create({
  baseURL: '/api',
  timeout: 25000,
});

axiosClient.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  config.headers['X-Cart-Session-Id'] = getOrCreateCartSessionId();
  return config;
});

axiosClient.interceptors.response.use(
  (response) => response.data,
  (error) => {
    const errBody = error.response?.data;
    const message =
      errBody?.message ||
      (error.code === 'ERR_NETWORK' || (error.response?.status === 500 && !errBody)
        ? 'Không kết nối được Backend (kiểm tra Spring Boot port 8080 & Oracle DB)'
        : error.message || 'Có lỗi xảy ra');
    const customError = new Error(message);
    customError.errorCode = errBody?.errorCode;
    customError.status = error.response?.status;
    return Promise.reject(customError);
  }
);

export { TOKEN_KEY };
export default axiosClient;
