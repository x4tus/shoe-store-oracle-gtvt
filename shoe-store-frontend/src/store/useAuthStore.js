import { create } from 'zustand';
import axiosClient, { TOKEN_KEY, resetCartSessionId } from '../api/axiosClient';

const USER_KEY = 'shoe_user_info';

export const useAuthStore = create((set) => ({
  user: JSON.parse(localStorage.getItem(USER_KEY) || 'null'),
  token: localStorage.getItem(TOKEN_KEY) || null,
  loading: false,

  setAuth: (token, user) => {
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(USER_KEY, JSON.stringify(user));
    set({ token, user });
  },

  refreshMe: async () => {
    const token = localStorage.getItem(TOKEN_KEY);
    if (!token) return null;
    try {
      const res = await axiosClient.get('/auth/me');
      if (res.data) {
        localStorage.setItem(USER_KEY, JSON.stringify(res.data));
        set({ user: res.data });
        return res.data;
      }
    } catch {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
      set({ token: null, user: null });
    }
    return null;
  },

  logout: () => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    resetCartSessionId();
    set({ token: null, user: null });
  },
}));
