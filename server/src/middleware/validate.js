import { HttpError } from './errors.js';

export const STATUSES = ['todo', 'in_progress', 'in_review', 'done'];
export const PRIORITIES = ['low', 'medium', 'high'];

export const LIMITS = {
  title: 200,
  description: 5000,
  comment: 2000,
  name: 50,
  relations: 25,
};

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const HEX_COLOR_RE = /^#[0-9a-f]{6}$/i;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

const fail = (message) => {
  throw new HttpError(400, message);
};

export const isUuid = (value) => typeof value === 'string' && UUID_RE.test(value);

export const requireUuid = (value, field = 'id') => {
  if (!isUuid(value)) fail(`Invalid ${field}.`);
  return value;
};

const text = (value, field, { max, required = false }) => {
  if (value === undefined && !required) return undefined;
  if (typeof value !== 'string') fail(`${field} must be text.`);
  const trimmed = value.trim();
  if (required && !trimmed) fail(`${field} is required.`);
  if (trimmed.length > max) fail(`${field} must be ${max} characters or fewer.`);
  return trimmed;
};

const oneOf = (value, field, allowed) => {
  if (value === undefined) return undefined;
  if (!allowed.includes(value)) fail(`${field} must be one of: ${allowed.join(', ')}.`);
  return value;
};

const date = (value, field) => {
  if (value === undefined) return undefined;
  if (value === null || value === '') return null;
  if (typeof value !== 'string' || !DATE_RE.test(value) || Number.isNaN(Date.parse(`${value}T00:00:00Z`))) {
    fail(`${field} must be a date in YYYY-MM-DD format.`);
  }
  return value;
};

const uuidList = (value, field) => {
  if (value === undefined) return undefined;
  if (!Array.isArray(value)) fail(`${field} must be a list.`);
  if (value.length > LIMITS.relations) fail(`${field} can contain at most ${LIMITS.relations} items.`);
  value.forEach((item) => requireUuid(item, field));
  return [...new Set(value)];
};

const color = (value) => {
  if (value === undefined) return undefined;
  if (typeof value !== 'string' || !HEX_COLOR_RE.test(value)) fail('color must be a hex value like #4f7cff.');
  return value.toLowerCase();
};

const ensureObject = (body) => {
  if (!body || typeof body !== 'object' || Array.isArray(body)) fail('Request body must be a JSON object.');
  return body;
};

const compact = (object) => Object.fromEntries(Object.entries(object).filter(([, value]) => value !== undefined));

export const parseTaskCreate = (body) => {
  ensureObject(body);
  return {
    title: text(body.title, 'title', { max: LIMITS.title, required: true }),
    description: text(body.description, 'description', { max: LIMITS.description }) ?? '',
    status: oneOf(body.status, 'status', STATUSES) ?? 'todo',
    priority: oneOf(body.priority, 'priority', PRIORITIES) ?? 'medium',
    dueDate: date(body.dueDate, 'dueDate') ?? null,
    assigneeIds: uuidList(body.assigneeIds, 'assigneeIds') ?? [],
    labelIds: uuidList(body.labelIds, 'labelIds') ?? [],
  };
};

export const parseTaskUpdate = (body) => {
  ensureObject(body);
  const parsed = compact({
    title: text(body.title, 'title', { max: LIMITS.title, required: body.title !== undefined }),
    description: text(body.description, 'description', { max: LIMITS.description }),
    status: oneOf(body.status, 'status', STATUSES),
    priority: oneOf(body.priority, 'priority', PRIORITIES),
    dueDate: date(body.dueDate, 'dueDate'),
    assigneeIds: uuidList(body.assigneeIds, 'assigneeIds'),
    labelIds: uuidList(body.labelIds, 'labelIds'),
  });
  if (!Object.keys(parsed).length) fail('Nothing to update.');
  return parsed;
};

export const parseComment = (body) => {
  ensureObject(body);
  return {
    taskId: requireUuid(body.taskId, 'taskId'),
    content: text(body.content, 'content', { max: LIMITS.comment, required: true }),
  };
};

export const parseNamedColor = (body) => {
  ensureObject(body);
  return {
    name: text(body.name, 'name', { max: LIMITS.name, required: true }),
    color: color(body.color) ?? '#7c6cff',
  };
};
