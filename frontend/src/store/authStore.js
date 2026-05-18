import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import api from '../services/api';

// Obtiene el slug de la URL: /barberia/login → 'barberia'
const getSlugFromUrl = () => {
  const parts = window.location.pathname.split('/').filter(Boolean);
  const reserved = ['login', 'register', 'admin', 'dashboard', 'super-admin'];
  if (parts.length >= 2 && !reserved.includes(parts[0])) {
    return parts[0];
  }
  return null;
};

const useAuthStore = create(
  persist(
    (set, get) => ({
      user: null,
      token: null,
      isAuthenticated: false,

      login: async (email, password) => {
        let res;
        if (email === 'super@saas.com') {
          res = await api.post('/auth/super-login', { email, password });
        } else {
          res = await api.post('/auth/login', { email, password });
        }
        const { user, token } = res.data;
        set({ user, token, isAuthenticated: true });
        api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
        return user;
      },

      register: async (data) => {
        const slug = getSlugFromUrl();
        const payload = slug ? { ...data, slug } : { ...data };
        const res = await api.post('/auth/register', payload);
        const { user, token } = res.data;
        set({ user, token, isAuthenticated: true });
        api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
        return user;
      },

      logout: () => {
        set({ user: null, token: null, isAuthenticated: false });
        delete api.defaults.headers.common['Authorization'];
      },

      refreshUser: async () => {
        try {
          const res = await api.get('/auth/me');
          set({ user: res.data });
        } catch {
          get().logout();
        }
      },
    }),
    {
      name: 'gymreservas-auth',
      onRehydrateStorage: () => (state) => {
        if (state?.token) {
          api.defaults.headers.common['Authorization'] = `Bearer ${state.token}`;
        }
      },
    }
  )
);

export default useAuthStore;
