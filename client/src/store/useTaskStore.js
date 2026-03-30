import { create } from 'zustand';
import { api } from '../services/api';

const replaceTask = (tasks, updatedTask) => tasks.map((task) => (task.id === updatedTask.id ? updatedTask : task));
const removeMemberFromTasks = (tasks, memberId) =>
  tasks.map((task) => ({
    ...task,
    assignees: (task.assignees || []).filter((assignee) => assignee.id !== memberId),
  }));
const removeLabelFromTasks = (tasks, labelId) =>
  tasks.map((task) => ({
    ...task,
    labels: (task.labels || []).filter((label) => label.id !== labelId),
  }));
const today = () => new Date(new Date().toDateString());
const buildAnalytics = (tasks, teamMembers, labels) => {
  const currentDay = today();
  return {
    totalTasks: tasks.length,
    completedTasks: tasks.filter((task) => task.status === 'done').length,
    overdueTasks: tasks.filter((task) => task.dueDate && new Date(task.dueDate) < currentDay && task.status !== 'done').length,
    dueSoonTasks: tasks.filter((task) => {
      if (!task.dueDate || task.status === 'done') return false;
      const diff = Math.ceil((new Date(task.dueDate).getTime() - currentDay.getTime()) / 86400000);
      return diff >= 0 && diff <= 3;
    }).length,
    memberCount: teamMembers.length,
    labelCount: labels.length,
  };
};

export const useTaskStore = create((set, get) => ({
  tasks: [],
  teamMembers: [],
  labels: [],
  analytics: null,
  selectedTaskId: null,
  selectedTaskDetail: null,
  filters: {
    search: '',
    priority: 'all',
    assignee: 'all',
    label: 'all',
  },
  loading: {
    bootstrap: true,
    taskDetail: false,
  },
  bootstrapError: '',
  toasts: [],
  isCreateModalOpen: false,
  createTaskStatus: 'todo',
  isMemberModalOpen: false,
  isLabelModalOpen: false,
  setFilters: (partial) => set((state) => ({ filters: { ...state.filters, ...partial } })),
  openCreateModal: (status = 'todo') => set({ isCreateModalOpen: true, createTaskStatus: status }),
  closeCreateModal: () => set({ isCreateModalOpen: false, createTaskStatus: 'todo' }),
  openMemberModal: () => set({ isMemberModalOpen: true }),
  closeMemberModal: () => set({ isMemberModalOpen: false }),
  openLabelModal: () => set({ isLabelModalOpen: true }),
  closeLabelModal: () => set({ isLabelModalOpen: false }),
  addToast: (toast) =>
    set((state) => ({
      toasts: [...state.toasts, { id: crypto.randomUUID(), tone: 'info', ...toast }],
    })),
  dismissToast: (id) =>
    set((state) => ({
      toasts: state.toasts.filter((toast) => toast.id !== id),
    })),
  fetchBootstrap: async () => {
    set((state) => ({ loading: { ...state.loading, bootstrap: true } }));
    try {
      const data = await api.getBootstrap();
      set({
        tasks: data.tasks,
        teamMembers: data.teamMembers,
        labels: data.labels,
        analytics: buildAnalytics(data.tasks, data.teamMembers, data.labels),
        bootstrapError: '',
        loading: { ...get().loading, bootstrap: false },
      });
      return true;
    } catch (error) {
      set((state) => ({
        loading: { ...state.loading, bootstrap: false },
        bootstrapError: error.message,
      }));
      get().addToast({ tone: 'error', title: 'Board failed to load', description: error.message });
      return false;
    }
  },
  openTask: async (taskId) => {
    set({
      selectedTaskId: taskId,
      loading: { ...get().loading, taskDetail: true },
    });

    try {
      const detail = await api.getTask(taskId);
      set({
        selectedTaskDetail: detail,
        loading: { ...get().loading, taskDetail: false },
      });
    } catch (error) {
      set((state) => ({ loading: { ...state.loading, taskDetail: false } }));
      get().addToast({ tone: 'error', title: 'Task detail unavailable', description: error.message });
    }
  },
  closeTask: () =>
    set({
      selectedTaskId: null,
      selectedTaskDetail: null,
    }),
  createTask: async (payload) => {
    const optimisticTask = {
      id: crypto.randomUUID(),
      title: payload.title,
      description: payload.description || '',
      status: payload.status || 'todo',
      priority: payload.priority || 'medium',
      dueDate: payload.dueDate || null,
      assignees: get().teamMembers.filter((member) => payload.assigneeIds?.includes(member.id)),
      labels: get().labels.filter((label) => payload.labelIds?.includes(label.id)),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      optimistic: true,
    };

    set((state) => ({
      tasks: [optimisticTask, ...state.tasks],
      isCreateModalOpen: false,
      createTaskStatus: 'todo',
    }));

    try {
      const data = await api.createTask(payload);
      set((state) => ({
        tasks: [data.task, ...state.tasks.filter((task) => task.id !== optimisticTask.id)],
        analytics: buildAnalytics(
          [data.task, ...state.tasks.filter((task) => task.id !== optimisticTask.id)],
          state.teamMembers,
          state.labels,
        ),
      }));
    } catch (error) {
      set((state) => ({
        tasks: state.tasks.filter((task) => task.id !== optimisticTask.id),
      }));
      get().addToast({ tone: 'error', title: 'Could not create task', description: error.message });
    }
  },
  updateTask: async (taskId, updates, options = {}) => {
    const previousTasks = get().tasks;
    const currentTask = previousTasks.find((task) => task.id === taskId);
    if (!currentTask) return;

    const optimisticTask = {
      ...currentTask,
      ...updates,
      assignees:
        updates.assigneeIds !== undefined
          ? get().teamMembers.filter((member) => updates.assigneeIds.includes(member.id))
          : currentTask.assignees,
      labels:
        updates.labelIds !== undefined
          ? get().labels.filter((label) => updates.labelIds.includes(label.id))
          : currentTask.labels,
    };

    set((state) => ({
      tasks: replaceTask(state.tasks, optimisticTask),
      selectedTaskDetail:
        state.selectedTaskDetail?.task?.id === taskId
          ? {
              ...state.selectedTaskDetail,
              task: optimisticTask,
            }
          : state.selectedTaskDetail,
    }));

    try {
      const data = await api.updateTask(taskId, updates);
      set((state) => ({
        tasks: replaceTask(state.tasks, data.task),
        analytics: buildAnalytics(replaceTask(state.tasks, data.task), state.teamMembers, state.labels),
        selectedTaskDetail:
          state.selectedTaskDetail?.task?.id === taskId ? data : state.selectedTaskDetail,
      }));
    } catch (error) {
      set({
        tasks: previousTasks,
        selectedTaskDetail:
          get().selectedTaskDetail?.task?.id === taskId
            ? { ...get().selectedTaskDetail, task: currentTask }
            : get().selectedTaskDetail,
      });
      if (!options.silent) {
        get().addToast({ tone: 'error', title: 'Could not update task', description: error.message });
      }
    }
  },
  moveTask: async (taskId, status) => {
    const task = get().tasks.find((item) => item.id === taskId);
    if (!task || task.status === status) return;
    await get().updateTask(taskId, { status }, { silent: false });
  },
  deleteTask: async (taskId) => {
    const previousTasks = get().tasks;
    set((state) => ({
      tasks: state.tasks.filter((task) => task.id !== taskId),
      analytics: buildAnalytics(
        state.tasks.filter((task) => task.id !== taskId),
        state.teamMembers,
        state.labels,
      ),
      selectedTaskDetail: state.selectedTaskDetail?.task?.id === taskId ? null : state.selectedTaskDetail,
      selectedTaskId: state.selectedTaskId === taskId ? null : state.selectedTaskId,
    }));

    try {
      await api.deleteTask(taskId);
    } catch (error) {
      set({ tasks: previousTasks });
      get().addToast({ tone: 'error', title: 'Could not delete task', description: error.message });
    }
  },
  createComment: async (taskId, content) => {
    const tempComment = {
      id: crypto.randomUUID(),
      taskId,
      content,
      createdAt: new Date().toISOString(),
      optimistic: true,
    };

    set((state) => ({
      selectedTaskDetail:
        state.selectedTaskDetail?.task?.id === taskId
          ? {
              ...state.selectedTaskDetail,
              comments: [...state.selectedTaskDetail.comments, tempComment],
            }
          : state.selectedTaskDetail,
    }));

    try {
      const comment = await api.createComment({ taskId, content });
      const detail = await api.getTask(taskId);
      set((state) => ({
        selectedTaskDetail: state.selectedTaskDetail?.task?.id === taskId ? detail : state.selectedTaskDetail,
      }));
      return comment;
    } catch (error) {
      set((state) => ({
        selectedTaskDetail:
          state.selectedTaskDetail?.task?.id === taskId
            ? {
                ...state.selectedTaskDetail,
                comments: state.selectedTaskDetail.comments.filter((comment) => comment.id !== tempComment.id),
              }
            : state.selectedTaskDetail,
      }));
      get().addToast({ tone: 'error', title: 'Comment not saved', description: error.message });
      return null;
    }
  },
  createMember: async (payload) => {
    try {
      const member = await api.createMember(payload);
      set((state) => ({
        teamMembers: [...state.teamMembers, member],
        analytics: buildAnalytics(state.tasks, [...state.teamMembers, member], state.labels),
      }));
    } catch (error) {
      get().addToast({ tone: 'error', title: 'Could not add member', description: error.message });
    }
  },
  createLabel: async (payload) => {
    try {
      const label = await api.createLabel(payload);
      set((state) => ({
        labels: [...state.labels, label],
        analytics: buildAnalytics(state.tasks, state.teamMembers, [...state.labels, label]),
      }));
    } catch (error) {
      get().addToast({ tone: 'error', title: 'Could not add label', description: error.message });
    }
  },
  deleteMember: async (memberId) => {
    const previousState = {
      teamMembers: get().teamMembers,
      tasks: get().tasks,
      selectedTaskDetail: get().selectedTaskDetail,
    };

    set((state) => {
      const nextTasks = removeMemberFromTasks(state.tasks, memberId);
      return {
        teamMembers: state.teamMembers.filter((member) => member.id !== memberId),
        tasks: nextTasks,
        analytics: buildAnalytics(nextTasks, state.teamMembers.filter((member) => member.id !== memberId), state.labels),
        selectedTaskDetail:
          state.selectedTaskDetail
            ? {
                ...state.selectedTaskDetail,
                task: {
                  ...state.selectedTaskDetail.task,
                  assignees: (state.selectedTaskDetail.task.assignees || []).filter((assignee) => assignee.id !== memberId),
                },
              }
            : null,
      };
    });

    try {
      await api.deleteMember(memberId);
    } catch (error) {
      set(previousState);
      get().addToast({ tone: 'error', title: 'Could not delete member', description: error.message });
    }
  },
  deleteLabel: async (labelId) => {
    const previousState = {
      labels: get().labels,
      tasks: get().tasks,
      selectedTaskDetail: get().selectedTaskDetail,
    };

    set((state) => {
      const nextTasks = removeLabelFromTasks(state.tasks, labelId);
      return {
        labels: state.labels.filter((label) => label.id !== labelId),
        tasks: nextTasks,
        analytics: buildAnalytics(nextTasks, state.teamMembers, state.labels.filter((label) => label.id !== labelId)),
        selectedTaskDetail:
          state.selectedTaskDetail
            ? {
                ...state.selectedTaskDetail,
                task: {
                  ...state.selectedTaskDetail.task,
                  labels: (state.selectedTaskDetail.task.labels || []).filter((label) => label.id !== labelId),
                },
              }
            : null,
      };
    });

    try {
      await api.deleteLabel(labelId);
    } catch (error) {
      set(previousState);
      get().addToast({ tone: 'error', title: 'Could not delete label', description: error.message });
    }
  },
}));
