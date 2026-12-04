import { HttpError } from '../middleware/errors.js';
import { createSupabaseClient } from './supabaseClient.js';

const taskSelect = `
  id,
  title,
  description,
  status,
  priority,
  due_date,
  created_at,
  updated_at,
  task_assignees (
    member_id,
    team_members ( id, name, color )
  ),
  task_labels (
    label_id,
    labels ( id, name, color )
  )
`;

const normalizeTask = (task) => ({
  id: task.id,
  title: task.title,
  description: task.description,
  status: task.status,
  priority: task.priority,
  dueDate: task.due_date,
  createdAt: task.created_at,
  updatedAt: task.updated_at,
  assignees: (task.task_assignees || []).map((item) => item.team_members).filter(Boolean),
  labels: (task.task_labels || []).map((item) => item.labels).filter(Boolean),
});

const humanizeStatus = (status) =>
  status
    .split('_')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');

// YYYY-MM-DD for "today" in the server's local time, compared as strings to avoid UTC off-by-one bugs.
const todayKey = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
};

const addDaysKey = (key, days) => {
  const [y, m, d] = key.split('-').map(Number);
  const date = new Date(y, m - 1, d + days);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
};

const insertActivity = async (supabase, userId, taskId, action) => {
  const { error } = await supabase.from('activity_logs').insert({ user_id: userId, task_id: taskId, action });
  // Activity is a nice-to-have; never fail the user's real change because the log write failed.
  if (error) console.error('[tasks] Could not record activity:', error);
};

// Make sure every referenced member / label exists and is visible to this user (RLS-scoped).
const assertOwnedIds = async (supabase, table, ids, label) => {
  if (!ids.length) return;
  const { data, error } = await supabase.from(table).select('id').in('id', ids);
  if (error) throw error;
  if ((data || []).length !== ids.length) {
    throw new HttpError(400, `One or more ${label} do not exist.`);
  }
};

const syncRelation = async (supabase, { table, foreignKey, userId, taskId, ids }) => {
  const { error: deleteError } = await supabase.from(table).delete().eq('task_id', taskId);
  if (deleteError) throw deleteError;

  if (ids.length) {
    const { error } = await supabase
      .from(table)
      .insert(ids.map((id) => ({ task_id: taskId, [foreignKey]: id, user_id: userId })));
    if (error) throw error;
  }
};

export const getBoardData = async (token, userId) => {
  const supabase = createSupabaseClient(token);

  const [tasksResult, membersResult, labelsResult] = await Promise.all([
    supabase.from('tasks').select(taskSelect).order('created_at', { ascending: false }),
    supabase.from('team_members').select('id, name, color, created_at').order('created_at', { ascending: true }),
    supabase.from('labels').select('id, name, color, created_at').order('created_at', { ascending: true }),
  ]);

  const failure = tasksResult.error || membersResult.error || labelsResult.error;
  if (failure) throw failure;

  const tasks = (tasksResult.data || []).map(normalizeTask);
  const members = membersResult.data || [];
  const labels = labelsResult.data || [];
  const today = todayKey();
  const soon = addDaysKey(today, 3);
  const open = tasks.filter((task) => task.status !== 'done');

  return {
    tasks,
    teamMembers: members,
    labels,
    analytics: {
      totalTasks: tasks.length,
      completedTasks: tasks.length - open.length,
      overdueTasks: open.filter((task) => task.dueDate && task.dueDate < today).length,
      dueSoonTasks: open.filter((task) => task.dueDate && task.dueDate >= today && task.dueDate <= soon).length,
      memberCount: members.length,
      labelCount: labels.length,
      currentUserId: userId,
    },
  };
};

export const getTaskDetail = async (token, taskId) => {
  const supabase = createSupabaseClient(token);

  const [taskResult, commentsResult, activityResult] = await Promise.all([
    supabase.from('tasks').select(taskSelect).eq('id', taskId).maybeSingle(),
    supabase
      .from('comments')
      .select('id, task_id, content, created_at')
      .eq('task_id', taskId)
      .order('created_at', { ascending: true }),
    supabase
      .from('activity_logs')
      .select('id, task_id, action, created_at')
      .eq('task_id', taskId)
      .order('created_at', { ascending: false })
      .limit(100),
  ]);

  const failure = taskResult.error || commentsResult.error || activityResult.error;
  if (failure) throw failure;
  if (!taskResult.data) throw new HttpError(404, 'Task not found.');

  return {
    task: normalizeTask(taskResult.data),
    comments: (commentsResult.data || []).map((comment) => ({
      id: comment.id,
      taskId: comment.task_id,
      content: comment.content,
      createdAt: comment.created_at,
    })),
    activity: (activityResult.data || []).map((item) => ({
      id: item.id,
      taskId: item.task_id,
      action: item.action,
      createdAt: item.created_at,
    })),
  };
};

export const createTask = async (token, userId, payload) => {
  const supabase = createSupabaseClient(token);
  const { title, description, status, priority, dueDate, assigneeIds, labelIds } = payload;

  await assertOwnedIds(supabase, 'team_members', assigneeIds, 'assignees');
  await assertOwnedIds(supabase, 'labels', labelIds, 'labels');

  const { data: task, error } = await supabase
    .from('tasks')
    .insert({ user_id: userId, title, description, status, priority, due_date: dueDate })
    .select('id')
    .single();

  if (error) throw error;

  try {
    await syncRelation(supabase, { table: 'task_assignees', foreignKey: 'member_id', userId, taskId: task.id, ids: assigneeIds });
    await syncRelation(supabase, { table: 'task_labels', foreignKey: 'label_id', userId, taskId: task.id, ids: labelIds });
  } catch (relationError) {
    // Roll back the half-created task so the board never shows a broken item.
    await supabase.from('tasks').delete().eq('id', task.id);
    throw relationError;
  }

  await insertActivity(supabase, userId, task.id, `Created task "${title}"`);
  return getTaskDetail(token, task.id);
};

export const updateTask = async (token, userId, taskId, payload) => {
  const supabase = createSupabaseClient(token);
  const { data: previousTask, error: previousTaskError } = await supabase
    .from('tasks')
    .select('title, status, priority, due_date')
    .eq('id', taskId)
    .maybeSingle();

  if (previousTaskError) throw previousTaskError;
  if (!previousTask) throw new HttpError(404, 'Task not found.');

  if (payload.assigneeIds) await assertOwnedIds(supabase, 'team_members', payload.assigneeIds, 'assignees');
  if (payload.labelIds) await assertOwnedIds(supabase, 'labels', payload.labelIds, 'labels');

  const updates = {
    ...(payload.title !== undefined ? { title: payload.title } : {}),
    ...(payload.description !== undefined ? { description: payload.description } : {}),
    ...(payload.status !== undefined ? { status: payload.status } : {}),
    ...(payload.priority !== undefined ? { priority: payload.priority } : {}),
    ...(payload.dueDate !== undefined ? { due_date: payload.dueDate } : {}),
  };

  if (Object.keys(updates).length) {
    const { error } = await supabase.from('tasks').update(updates).eq('id', taskId);
    if (error) throw error;
  }

  if (payload.assigneeIds !== undefined) {
    await syncRelation(supabase, { table: 'task_assignees', foreignKey: 'member_id', userId, taskId, ids: payload.assigneeIds });
  }
  if (payload.labelIds !== undefined) {
    await syncRelation(supabase, { table: 'task_labels', foreignKey: 'label_id', userId, taskId, ids: payload.labelIds });
  }

  const messages = [];
  if (payload.status && payload.status !== previousTask.status) {
    messages.push(`Moved from ${humanizeStatus(previousTask.status)} to ${humanizeStatus(payload.status)}`);
  }
  if (payload.title && payload.title !== previousTask.title) messages.push(`Renamed task to "${payload.title}"`);
  if (payload.priority && payload.priority !== previousTask.priority) messages.push(`Set priority to ${payload.priority}`);
  if (payload.dueDate !== undefined && payload.dueDate !== previousTask.due_date) {
    messages.push(payload.dueDate ? `Set due date to ${payload.dueDate}` : 'Cleared the due date');
  }
  if (payload.assigneeIds) messages.push('Updated assignees');
  if (payload.labelIds) messages.push('Updated labels');

  // Sequential so the log keeps a stable order.
  for (const message of messages) {
    await insertActivity(supabase, userId, taskId, message);
  }

  return getTaskDetail(token, taskId);
};

const deleteOwned = async (token, table, id, label) => {
  const supabase = createSupabaseClient(token);
  const { data, error } = await supabase.from(table).delete().eq('id', id).select('id');
  if (error) throw error;
  if (!data?.length) throw new HttpError(404, `${label} not found.`);
  return { success: true };
};

export const deleteTask = (token, taskId) => deleteOwned(token, 'tasks', taskId, 'Task');
export const deleteMember = (token, memberId) => deleteOwned(token, 'team_members', memberId, 'Member');
export const deleteLabel = (token, labelId) => deleteOwned(token, 'labels', labelId, 'Label');

const createNamed = async (token, table, userId, { name, color }) => {
  const supabase = createSupabaseClient(token);
  const { data, error } = await supabase
    .from(table)
    .insert({ user_id: userId, name, color })
    .select('id, name, color, created_at')
    .single();
  if (error) throw error;
  return data;
};

export const createMember = (token, userId, payload) => createNamed(token, 'team_members', userId, payload);
export const createLabel = (token, userId, payload) => createNamed(token, 'labels', userId, payload);
