import { env } from '../utils/env';

let handlers = {
  getToken: async () => '',
  onUnauthorized: () => {},
};

export const setAuthHandlers = (next) => {
  handlers = { ...handlers, ...next };
};

const request = async (path, { headers, ...options } = {}) => {
  const token = await handlers.getToken();
  let response;

  try {
    response = await fetch(`${env.apiUrl}${path}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(headers || {}),
      },
    });
  } catch {
    throw new Error('Could not reach the server. Is the API running?');
  }

  if (response.status === 401) {
    handlers.onUnauthorized();
  }

  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.message || `Request failed (${response.status}).`);
  }

  if (response.status === 204) return null;
  return response.json();
};

const id = (value) => encodeURIComponent(value);
const json = (method, payload) => ({ method, body: JSON.stringify(payload) });

export const api = {
  getBootstrap: () => request('/bootstrap'),
  getTask: (taskId) => request(`/tasks/${id(taskId)}`),
  createTask: (payload) => request('/tasks', json('POST', payload)),
  updateTask: (taskId, payload) => request(`/tasks/${id(taskId)}`, json('PATCH', payload)),
  deleteTask: (taskId) => request(`/tasks/${id(taskId)}`, { method: 'DELETE' }),
  getComments: (taskId) => request(`/comments/${id(taskId)}`),
  createComment: (payload) => request('/comments', json('POST', payload)),
  createMember: (payload) => request('/team-members', json('POST', payload)),
  deleteMember: (memberId) => request(`/team-members/${id(memberId)}`, { method: 'DELETE' }),
  createLabel: (payload) => request('/labels', json('POST', payload)),
  deleteLabel: (labelId) => request(`/labels/${id(labelId)}`, { method: 'DELETE' }),
};
