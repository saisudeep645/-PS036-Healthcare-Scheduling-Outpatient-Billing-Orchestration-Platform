import { createContext, useContext, useState } from 'react';
import { authService } from '../services/authService';

const Ctx = createContext(null);
export const useAuth = () => useContext(Ctx);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(authService.getUser());

  const login = async (email, password) => setUser(await authService.login(email, password));
  const register = async (name, email, password) => setUser(await authService.register(name, email, password));
  const changePassword = async (current, next) => setUser(await authService.changePassword(current, next));
  const logout = () => {
    authService.logout();
    setUser(null);
  };

  return <Ctx.Provider value={{ user, login, register, changePassword, logout }}>{children}</Ctx.Provider>;
}
