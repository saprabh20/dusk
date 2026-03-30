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
    team_members (
      id,
      name,
      color
    )
  ),
  task_labels (
    label_id,
    labels (
      id,
      name,
      color
    )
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
  assignees: (task.task_assignees || [])
    .map((item) => item.team_members)
    .filter(Boolean),
  labels: (task.task_labels || [])
    .map((item) => item.labels)
    .filter(Boolean),
});

const humanizeStatus = (status) =>
  status
    .split('_')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');

const insertActivity = async (supabase, userId, taskId, action) => {
  const { error } = await supabase.from('activity_logs').insert({
    user_id: userId,
    task_id: taskId,
    action,
  });

  if (error) {
    throw error;
  }
};

const syncTaskAssignees = async (supabase, userId, taskId, assigneeIds = []) => {
  const { error: deleteAssigneesError } = await supabase.from('task_assignees').delete().eq('task_id', taskId);
  if (deleteAssigneesError) {
    throw deleteAssigneesError;
  }

  if (assigneeIds.length) {
    const { error } = await supabase.from('task_assignees').insert(
      assigneeIds.map((memberId) => ({
        task_id: taskId,
        member_id: memberId,
        user_id: userId,
      })),
    );

    if (error) {
      throw error;
    }
  }
};

const syncTaskLabels = async (supabase, userId, taskId, labelIds = []) => {
  const { error: deleteLabelsError } = await supabase.from('task_labels').delete().eq('task_id', taskId);
  if (deleteLabelsError) {
    throw deleteLabelsError;
  }

  if (labelIds.length) {
    const { error } = await supabase.from('task_labels').insert(
      labelIds.map((labelId) => ({
        task_id: taskId,
        label_id: labelId,
        user_id: userId,
      })),
    );

    if (error) {
      throw error;
    }
  }
};

export const getBoardData = async (token, userId) => {
  const supabase = createSupabaseClient(token);

  const [{ data: tasks, error: tasksError }, { data: members, error: membersError }, { data: labels, error: labelsError }] =
    await Promise.all([
      supabase.from('tasks').select(taskSelect).order('created_at', { ascending: false }),
      supabase.from('team_members').select('id, name, color, created_at').order('created_at', { ascending: true }),
      supabase.from('labels').select('id, name, color, created_at').order('created_at', { ascending: true }),
    ]);

  if (tasksError || membersError || labelsError) {
    throw tasksError || membersError || labelsError;
  }

  const normalizedTasks = (tasks || []).map(normalizeTask);
  const overdueTasks = normalizedTasks.filter(
    (task) => task.dueDate && new Date(task.dueDate) < new Date(new Date().toDateString()) && task.status !== 'done',
  ).length;
  const completedTasks = normalizedTasks.filter((task) => task.status === 'done').length;
  const dueSoonTasks = normalizedTasks.filter((task) => {
    if (!task.dueDate || task.status === 'done') {
      return false;
    }

    const due = new Date(task.dueDate);
    const today = new Date(new Date().toDateString());
    const diffDays = Math.ceil((due.getTime() - today.getTime()) / 86400000);
    return diffDays >= 0 && diffDays <= 3;
  }).length;

  return {
    tasks: normalizedTasks,
    teamMembers: members || [],
    labels: labels || [],
    analytics: {
      totalTasks: normalizedTasks.length,
      completedTasks,
      overdueTasks,
      dueSoonTasks,
      memberCount: (members || []).length,
      labelCount: (labels || []).length,
      currentUserId: userId,
    },
  };
};

export const getTaskDetail = async (token, taskId) => {
  const supabase = createSupabaseClient(token);

  const [{ data: task, error: taskError }, { data: comments, error: commentsError }, { data: activity, error: activityError }] =
    await Promise.all([
      supabase.from('tasks').select(taskSelect).eq('id', taskId).single(),
      supabase.from('comments').select('id, task_id, content, created_at').eq('task_id', taskId).order('created_at', { ascending: true }),
      supabase.from('activity_logs').select('id, task_id, action, created_at').eq('task_id', taskId).order('created_at', { ascending: false }),
    ]);

  if (taskError || commentsError || activityError) {
    throw taskError || commentsError || activityError;
  }

  return {
    task: normalizeTask(task),
    comments: (comments || []).map((comment) => ({
      id: comment.id,
      taskId: comment.task_id,
      content: comment.content,
      createdAt: comment.created_at,
    })),
    activity: (activity || []).map((item) => ({
      id: item.id,
      taskId: item.task_id,
      action: item.action,
      createdAt: item.created_at,
    })),
  };
};

export const createTask = async (token, userId, payload) => {
  const supabase = createSupabaseClient(token);
  const {
    title,
    description = '',
    status = 'todo',
    priority = 'medium',
    dueDate = null,
    assigneeIds = [],
    labelIds = [],
  } = payload;

  const { data: task, error } = await supabase
    .from('tasks')
    .insert({
      user_id: userId,
      title,
      description,
      status,
      priority,
      due_date: dueDate,
    })
    .select(taskSelect)
    .single();

  if (error) {
    throw error;
  }

  await syncTaskAssignees(supabase, userId, task.id, assigneeIds);
  await syncTaskLabels(supabase, userId, task.id, labelIds);
  await insertActivity(supabase, userId, task.id, `Created task "${title}"`);

  return getTaskDetail(token, task.id);
};

export const updateTask = async (token, userId, taskId, payload) => {
  const supabase = createSupabaseClient(token);
  const { data: previousTask, error: previousTaskError } = await supabase
    .from('tasks')
    .select('title, status, priority')
    .eq('id', taskId)
    .single();

  if (previousTaskError) {
    throw previousTaskError;
  }

  const updates = {
    ...(payload.title !== undefined ? { title: payload.title } : {}),
    ...(payload.description !== undefined ? { description: payload.description } : {}),
    ...(payload.status !== undefined ? { status: payload.status } : {}),
    ...(payload.priority !== undefined ? { priority: payload.priority } : {}),
    ...(payload.dueDate !== undefined ? { due_date: payload.dueDate } : {}),
  };

  if (Object.keys(updates).length) {
    const { error } = await supabase.from('tasks').update(updates).eq('id', taskId);
    if (error) {
      throw error;
    }
  }

  if (payload.assigneeIds !== undefined) {
    await syncTaskAssignees(supabase, userId, taskId, payload.assigneeIds);
  }

  if (payload.labelIds !== undefined) {
    await syncTaskLabels(supabase, userId, taskId, payload.labelIds);
  }

  const activityMessages = [];
  if (payload.status && payload.status !== previousTask.status) {
    activityMessages.push(`Moved from ${humanizeStatus(previousTask.status)} to ${humanizeStatus(payload.status)}`);
  }
  if (payload.title && payload.title !== previousTask.title) {
    activityMessages.push(`Renamed task to "${payload.title}"`);
  }
  if (payload.priority && payload.priority !== previousTask.priority) {
    activityMessages.push(`Updated priority to ${payload.priority}`);
  }
  if (payload.assigneeIds) {
    activityMessages.push('Updated assignees');
  }
  if (payload.labelIds) {
    activityMessages.push('Updated labels');
  }

  await Promise.all(activityMessages.map((message) => insertActivity(supabase, userId, taskId, message)));
  return getTaskDetail(token, taskId);
};

export const deleteTask = async (token, userId, taskId) => {
  const supabase = createSupabaseClient(token);
  await insertActivity(supabase, userId, taskId, 'Deleted task');

  const { error } = await supabase.from('tasks').delete().eq('id', taskId);
  if (error) {
    throw error;
  }

  return { success: true };
};

export const createMember = async (token, userId, payload) => {
  const supabase = createSupabaseClient(token);
  const { data, error } = await supabase
    .from('team_members')
    .insert({
      user_id: userId,
      name: payload.name,
      color: payload.color,
    })
    .select('id, name, color, created_at')
    .single();

  if (error) {
    throw error;
  }

  return data;
};

export const createLabel = async (token, userId, payload) => {
  const supabase = createSupabaseClient(token);
  const { data, error } = await supabase
    .from('labels')
    .insert({
      user_id: userId,
      name: payload.name,
      color: payload.color,
    })
    .select('id, name, color, created_at')
    .single();

  if (error) {
    throw error;
  }

  return data;
};

export const deleteMember = async (token, memberId) => {
  const supabase = createSupabaseClient(token);
  const { error } = await supabase.from('team_members').delete().eq('id', memberId);

  if (error) {
    throw error;
  }

  return { success: true };
};

export const deleteLabel = async (token, labelId) => {
  const supabase = createSupabaseClient(token);
  const { error } = await supabase.from('labels').delete().eq('id', labelId);

  if (error) {
    throw error;
  }

  return { success: true };
};
