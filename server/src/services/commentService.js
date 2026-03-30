import { createSupabaseClient } from './supabaseClient.js';

export const getCommentsByTaskId = async (token, taskId) => {
  const supabase = createSupabaseClient(token);
  const { data, error } = await supabase
    .from('comments')
    .select('id, task_id, content, created_at')
    .eq('task_id', taskId)
    .order('created_at', { ascending: true });

  if (error) {
    throw error;
  }

  return (data || []).map((comment) => ({
    id: comment.id,
    taskId: comment.task_id,
    content: comment.content,
    createdAt: comment.created_at,
  }));
};

export const createComment = async (token, userId, payload) => {
  const supabase = createSupabaseClient(token);
  const { data, error } = await supabase
    .from('comments')
    .insert({
      user_id: userId,
      task_id: payload.taskId,
      content: payload.content,
    })
    .select('id, task_id, content, created_at')
    .single();

  if (error) {
    throw error;
  }

  const { error: activityError } = await supabase.from('activity_logs').insert({
    user_id: userId,
    task_id: payload.taskId,
    action: 'Added a comment',
  });

  if (activityError) {
    throw activityError;
  }

  return {
    id: data.id,
    taskId: data.task_id,
    content: data.content,
    createdAt: data.created_at,
  };
};

