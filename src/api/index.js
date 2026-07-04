import axios from 'axios';

// Create an Axios instance with defaults
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  withCredentials: true, // Crucial: This ensures the browser sends the httpOnly cookie with every request
  headers: {
    'Content-Type': 'application/json',
  },
});

// ─── Auth APIs ───
export const authAPI = {
  isLoggedIn: () => api.get('/auth/isLoggedIn').then((res) => res.data),
  login: (email, password) =>
    api.post('/auth/login', { email, password }).then((res) => res.data),
  register: (name, email, password) =>
    api.post('/auth/register', { name, email, password }).then((res) => res.data),
  logout: () => api.post('/auth/logout').then((res) => res.data),
};

// ─── Account APIs ───
export const accountAPI = {
  getAll: () => api.get('/accounts/').then((res) => res.data),
  create: (currency = 'INR') => api.post('/accounts/', { currency }).then((res) => res.data),
  getBalance: (accountId) =>
    api.get(`/accounts/balance/${accountId}`).then((res) => res.data),
  getLedger: (accountId) =>
    api.get(`/accounts/getLedger/${accountId}`).then((res) => res.data),
};

// ─── Transaction APIs ───
export const transactionAPI = {
  transfer: (senderAccountId, receiverAccountId, amount, idempotencyKey) =>
    api
      .post('/transactions/', { senderAccountId, receiverAccountId, amount, idempotencyKey })
      .then((res) => res.data),
  cashDeposit: (toAccount, amount, idempotencyKey) =>
    api
      .post('/transactions/cashDeposit', { toAccount, amount, idempotencyKey })
      .then((res) => res.data),
  getHistory: (accountId) =>
    api
      .get(`/transactions/history/${accountId}`)
      .then((res) => res.data),
  getSystemDepositHistory: (accountId) =>
    api
      .get(`/transactions/systemDepositHistory/${accountId}`)
      .then((res) => res.data),
  downloadHistoryPDF: (accountId, fromDate, toDate) =>
    api
      .post(
        '/transactions/historyPDF',
        { accountId, fromDate, toDate },
        { responseType: 'blob' }
      )
      .then((res) => res.data),
};

export default api;
