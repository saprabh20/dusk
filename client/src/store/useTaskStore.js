import { addDays, format } from 'date-fns';
import { create } from 'zustand';
import { api } from '../services/api';
import { todayKey } from '../utils/date';

const replaceTask = (tasks, updatedTask) => tasks.map((task) => (task.id === updatedTask.id ? updatedTask : task));
const withoutRelation = (tasks, key, id) =>
  tasks.map((task) => ({ ...task, [key]: (task[key] || []).filter((item) => item.id !== id) }));

// Dates are compared as YYYY-MM-DD strings in the user's local time zone.
const buildAnalytics = (tasks, teamMembers, labels) => {
  const today = todayKey();
  const soon = format(addDays(new Date(), 3), 'yyyy-MM-dd');
  const open = tasks.filter((task) => task.status !== 'done');
  return {
    totalTasks: tasks.length,
    completedTasks: tasks.length - open.length,
    overdueTasks: open.filter((task) => task.dueDate && task.dueDate < today).length,
    dueSoonTasks: open.filter((task) => task.dueDate && task.dueDate >= today && task.dueDate <= soon).length,
    memberCount: teamMembers.length,
    labelCount: labels.length,
  };
};

const initialState = () => ({
  tasks: [],
  teamMembers: [],
  labels: [],
  analytics: null,
  selectedTaskId: null,
  selectedTaskDetail: null,
  filters: { search: '', priority: 'all', assignee: 'all', label: 'all' },
  loading: { bootstrap: true, taskDetail: false },
  bootstrapError: '',
  toasts: [],
  isCreateModalOpen: false,
  createTaskStatus: 'todo',
  isMemberModalOpen: false,
  isLabelModalOpen: false,
});

export const useTaskStore = create((set, get) => {
  // Recompute analytics whenever the lists change, so numbers never drift after a rollback.
  const commit = (partial) =>
    set((state) => {
      const next = { ...state, ...(typeof partial === 'function' ? partial(state) : partial) };
      return { ...next, analytics: buildAnalytics(next.tasks, next.teamMembers, next.labels) };
    });

  const toastError = (title, error) => get().addToast({ tone: 'error', title, description: error.message });

  return {
    ...initialState(),

    reset: () => set(initialState()),

    setFilters: (partial) => set((state) => ({ filters: { ...state.filters, ...partial } })),
    clearFilters: () => set({ filters: initialState().filters }),
    openCreateModal: (status = 'todo') => set({ isCreateModalOpen: true, createTaskStatus: status }),
    closeCreateModal: () => set({ isCreateModalOpen: false, createTaskStatus: 'todo' }),
    openMemberModal: () => set({ isMemberModalOpen: true }),
    closeMemberModal: () => set({ isMemberModalOpen: false }),
    openLabelModal: () => set({ isLabelModalOpen: true }),
    closeLabelModal: () => set({ isLabelModalOpen: false }),

    addToast: (toast) =>
      set((state) => ({ toasts: [...state.toasts.slice(-3), { id: crypto.randomUUID(), tone: 'info', ...toast }] })),
    dismissToast: (id) => set((state) => ({ toasts: state.toasts.filter((toast) => toast.id !== id) })),

    fetchBootstrap: async () => {
      set((state) => ({ loading: { ...state.loading, bootstrap: true }, bootstrapError: '' }));
      try {
        const data = await api.getBootstrap();
        commit({
          tasks: data.tasks,
          teamMembers: data.teamMembers,
          labels: data.labels,
          bootstrapError: '',
          loading: { ...get().loading, bootstrap: false },
        });
        return true;
      } catch (error) {
        set((state) => ({ loading: { ...state.loading, bootstrap: false }, bootstrapError: error.message }));
        return false;
      }
    },

    openTask: async (taskId) => {
      const task = get().tasks.find((item) => item.id === taskId);
      if (!task || task.optimistic) return;

      set((state) => ({
        selectedTaskId: taskId,
        selectedTaskDetail: null,
        loading: { ...state.loading, taskDetail: true },
      }));

      try {
        const detail = await api.getTask(taskId);
        // Ignore the answer if the user already opened another task or closed the drawer.
        if (get().selectedTaskId !== taskId) return;
        set((state) => ({ selectedTaskDetail: detail, loading: { ...state.loading, taskDetail: false } }));
      } catch (error) {
        set((state) => ({ selectedTaskId: null, loading: { ...state.loading, taskDetail: false } }));
        toastError('Task detail unavailable', error);
      }
    },

    closeTask: () => set({ selectedTaskId: null, selectedTaskDetail: null }),

    createTask: async (payload) => {
      const optimisticTask = {
        id: `temp-${crypto.randomUUID()}`,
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

      commit((state) => ({
        tasks: [optimisticTask, ...state.tasks],
        isCreateModalOpen: false,
        createTaskStatus: 'todo',
      }));

      try {
        const data = await api.createTask(payload);
        commit((state) => ({ tasks: state.tasks.map((task) => (task.id === optimisticTask.id ? data.task : task)) }));
        get().addToast({ tone: 'success', title: 'Task created', description: data.task.title });
      } catch (error) {
        commit((state) => ({ tasks: state.tasks.filter((task) => task.id !== optimisticTask.id) }));
        toastError('Could not create task', error);
      }
    },

    updateTask: async (taskId, updates) => {
      const previousTasks = get().tasks;
      const previousDetail = get().selectedTaskDetail;
      const currentTask = previousTasks.find((task) => task.id === taskId);
      if (!currentTask || currentTask.optimistic) return;

      const { assigneeIds, labelIds, ...fields } = updates;
      const optimisticTask = {
        ...currentTask,
        ...fields,
        assignees: assigneeIds ? get().teamMembers.filter((member) => assigneeIds.includes(member.id)) : currentTask.assignees,
        labels: labelIds ? get().labels.filter((label) => labelIds.includes(label.id)) : currentTask.labels,
      };

      commit((state) => ({
        tasks: replaceTask(state.tasks, optimisticTask),
        selectedTaskDetail:
          state.selectedTaskDetail?.task?.id === taskId
            ? { ...state.selectedTaskDetail, task: optimisticTask }
            : state.selectedTaskDetail,
      }));

      try {
        const data = await api.updateTask(taskId, updates);
        commit((state) => ({
          tasks: replaceTask(state.tasks, data.task),
          selectedTaskDetail: state.selectedTaskDetail?.task?.id === taskId ? data : state.selectedTaskDetail,
        }));
      } catch (error) {
        commit({
          tasks: previousTasks,
          selectedTaskDetail: get().selectedTaskDetail?.task?.id === taskId ? previousDetail : get().selectedTaskDetail,
        });
        toastError('Could not update task', error);
      }
    },

    moveTask: async (taskId, status) => {
      const task = get().tasks.find((item) => item.id === taskId);
      if (!task || task.status === status) return;
      await get().updateTask(taskId, { status });
    },

    deleteTask: async (taskId) => {
      const previous = { tasks: get().tasks, selectedTaskId: get().selectedTaskId, selectedTaskDetail: get().selectedTaskDetail };
      commit((state) => ({
        tasks: state.tasks.filter((task) => task.id !== taskId),
        selectedTaskDetail: state.selectedTaskDetail?.task?.id === taskId ? null : state.selectedTaskDetail,
        selectedTaskId: state.selectedTaskId === taskId ? null : state.selectedTaskId,
      }));

      try {
        await api.deleteTask(taskId);
        get().addToast({ tone: 'success', title: 'Task deleted' });
      } catch (error) {
        commit(previous);
        toastError('Could not delete task', error);
      }
    },

    createComment: async (taskId, content) => {
      const tempComment = { id: `temp-${crypto.randomUUID()}`, taskId, content, createdAt: new Date().toISOString(), optimistic: true };
      const patchComments = (fn) =>
        set((state) => ({
          selectedTaskDetail:
            state.selectedTaskDetail?.task?.id === taskId
              ? { ...state.selectedTaskDetail, comments: fn(state.selectedTaskDetail.comments) }
              : state.selectedTaskDetail,
        }));

      patchComments((comments) => [...comments, tempComment]);

      try {
        await api.createComment({ taskId, content });
        const detail = await api.getTask(taskId);
        set((state) => ({
          selectedTaskDetail: state.selectedTaskDetail?.task?.id === taskId ? detail : state.selectedTaskDetail,
        }));
        return true;
      } catch (error) {
        patchComments((comments) => comments.filter((comment) => comment.id !== tempComment.id));
        toastError('Comment not saved', error);
        return false;
      }
    },

    createMember: async (payload) => {
      try {
        const member = await api.createMember(payload);
        commit((state) => ({ teamMembers: [...state.teamMembers, member] }));
        return true;
      } catch (error) {
        toastError('Could not add member', error);
        return false;
      }
    },

    createLabel: async (payload) => {
      try {
        const label = await api.createLabel(payload);
        commit((state) => ({ labels: [...state.labels, label] }));
        return true;
      } catch (error) {
        toastError('Could not add label', error);
        return false;
      }
    },

    deleteMember: async (memberId) => {
      const previous = { teamMembers: get().teamMembers, tasks: get().tasks, selectedTaskDetail: get().selectedTaskDetail, filters: get().filters };
      commit((state) => ({
        teamMembers: state.teamMembers.filter((member) => member.id !== memberId),
        tasks: withoutRelation(state.tasks, 'assignees', memberId),
        filters: state.filters.assignee === memberId ? { ...state.filters, assignee: 'all' } : state.filters,
        selectedTaskDetail: state.selectedTaskDetail
          ? { ...state.selectedTaskDetail, task: withoutRelation([state.selectedTaskDetail.task], 'assignees', memberId)[0] }
          : null,
      }));

      try {
        await api.deleteMember(memberId);
      } catch (error) {
        commit(previous);
        toastError('Could not delete member', error);
      }
    },

    deleteLabel: async (labelId) => {
      const previous = { labels: get().labels, tasks: get().tasks, selectedTaskDetail: get().selectedTaskDetail, filters: get().filters };
      commit((state) => ({
        labels: state.labels.filter((label) => label.id !== labelId),
        tasks: withoutRelation(state.tasks, 'labels', labelId),
        filters: state.filters.label === labelId ? { ...state.filters, label: 'all' } : state.filters,
        selectedTaskDetail: state.selectedTaskDetail
          ? { ...state.selectedTaskDetail, task: withoutRelation([state.selectedTaskDetail.task], 'labels', labelId)[0] }
          : null,
      }));

      try {
        await api.deleteLabel(labelId);
      } catch (error) {
        commit(previous);
        toastError('Could not delete label', error);
      }
    },
  };
});
