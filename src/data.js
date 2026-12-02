import example from '../docs/datos-ejemplo.json';

export const practiceMode = import.meta.env.MODE === 'demo';
export const readOnlyMode = import.meta.env.MODE === 'lectura';
export let student, subjects, tasks, previousWeeks, activity;

async function requestJson(path, options) {
  const response = await fetch(path, options);
  if (!response.ok) throw new Error(`La API respondió ${response.status}.`);
  return response.json();
}

export async function loadDashboard() {
  const dashboard = practiceMode ? example : await requestJson('/api/dashboard');
  ({ student, subjects, tasks, previousWeeks, activity } = dashboard);
}

export async function saveTask(task, done) {
  if (practiceMode) return { ...task, done };

  return requestJson(`/api/tasks/${task.id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ done }),
  });
}

export function getTaskStats() {
  const pending = tasks.filter((task) => !task.done);
  const completed = tasks.length - pending.length;
  return {
    pending: pending.length,
    highPriority: pending.filter((task) => task.priority === 'Alta').length,
    completed,
    total: tasks.length,
    progress: tasks.length ? Math.round(completed / tasks.length * 100) : 0,
  };
}
