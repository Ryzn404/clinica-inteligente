import axios from 'axios'
const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE || 'http://localhost:4000'
})
api.interceptors.request.use(cfg => {
  const token = localStorage.getItem('token')
  if (token) cfg.headers.Authorization = `Bearer ${token}`
  return cfg
})
// sessão vencida: volta para o login
api.interceptors.response.use(undefined, error => {
  if (error.response?.status === 401 && localStorage.getItem('token')) {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    window.location.assign('/login')
  }
  return Promise.reject(error)
})

export const errorMessage = (e) =>
  e.response?.data?.error || 'Não foi possível falar com o servidor. Tente de novo em instantes.'

export default api
