import { HttpError } from '../middleware/errors.js';
import { createSupabaseClient } from './supabaseClient.js';

// RLS hides other users' tasks, so this doubles as an ownership check.
export const assertTaskVisible = async (supabase, taskId) => {
  const { data, error } = await supabase.from('tasks').select('id').eq('id', taskId).maybeSingle();
  if (error) throw error;
  if (!data) throw new HttpError(404, 'Task not found.');
};

const normalizeComment = (comment) => ({
  id: comment.id,
  taskId: comment.task_id,
  content: comment.content,
  createdAt: comment.created_at,
});

export const getCommentsByTaskId = async (token, taskId) => {
  const supabase = createSupabaseClient(token);
  const { data, error } = await supabase
    .from('comments')
    .select('id, task_id, content, created_at')
    .eq('task_id', taskId)
    .order('created_at', { ascending: true });

  if (error) throw error;
  return (data || []).map(normalizeComment);
};

export const createComment = async (token, userId, { taskId, content }) => {
  const supabase = createSupabaseClient(token);
  await assertTaskVisible(supabase, taskId);

  const { data, error } = await supabase
    .from('comments')
    .insert({ user_id: userId, task_id: taskId, content })
    .select('id, task_id, content, created_at')
    .single();

  if (error) throw error;

  const { error: activityError } = await supabase.from('activity_logs').insert({
    user_id: userId,
    task_id: taskId,
    action: 'Added a comment',
  });
  if (activityError) console.error('[comments] Could not record activity:', activityError);

  return normalizeComment(data);
};
