import { env } from '../utils/env';

let accessTokenGetter = () => '';

export const setAccessTokenGetter = (getter) => {
  accessTokenGetter = getter;
};

const request = async (path, options = {}) => {
  const token = accessTokenGetter();
  const response = await fetch(`${env.apiUrl}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
    ...options,
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ message: 'Request failed' }));
    throw new Error(error.message || 'Request failed');
  }

  if (response.status === 204) return null;
  return response.json();
};

export const api = {
  getBootstrap: () => request('/bootstrap'),
  getTask: (id) => request(`/tasks/${id}`),
  createTask: (payload) => request('/tasks', { method: 'POST', body: JSON.stringify(payload) }),
  updateTask: (id, payload) => request(`/tasks/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  deleteTask: (id) => request(`/tasks/${id}`, { method: 'DELETE' }),
  getComments: (taskId) => request(`/comments/${taskId}`),
  createComment: (payload) => request('/comments', { method: 'POST', body: JSON.stringify(payload) }),
  createMember: (payload) => request('/team-members', { method: 'POST', body: JSON.stringify(payload) }),
  deleteMember: (id) => request(`/team-members/${id}`, { method: 'DELETE' }),
  createLabel: (payload) => request('/labels', { method: 'POST', body: JSON.stringify(payload) }),
  deleteLabel: (id) => request(`/labels/${id}`, { method: 'DELETE' }),
};
