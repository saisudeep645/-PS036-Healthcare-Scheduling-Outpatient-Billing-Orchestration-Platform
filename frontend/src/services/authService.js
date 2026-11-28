import api from './api';

const save = (d) => {
  const user = { id: d.id, name: d.name, email: d.email, role: d.role, mustChangePassword: !!d.mustChangePassword };
  localStorage.setItem('medicare_token', d.token);
  localStorage.setItem('medicare_user', JSON.stringify(user));
  return user;
};

export const authService = {
  async login(email, password) {
    const { data } = await api.post('/api/auth/login', { email, password });
    return save(data);
  },
  async register(name, email, password) {
    const { data } = await api.post('/api/auth/register', { name, email, password });
    return save(data);
  },
  async changePassword(currentPassword, newPassword) {
    const { data } = await api.post('/api/auth/change-password', { currentPassword, newPassword });
    return save(data);
  },
  logout() {
    localStorage.removeItem('medicare_token');
    localStorage.removeItem('medicare_user');
  },
  getUser() {
    try {
      return JSON.parse(localStorage.getItem('medicare_user'));
    } catch {
      return null;
    }
  },
};
