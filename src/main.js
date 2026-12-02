import { BarController, BarElement, CategoryScale, Chart, LinearScale, Tooltip } from 'chart.js';
import {
  Atom, BookOpen, Calculator, CircleCheck, CodeXml, createIcons, GraduationCap,
  Info, Languages, LayoutDashboard, Lightbulb, ListTodo, PanelsTopLeft, Plus, Star, TrendingUp,
} from 'lucide';
import {
  activity, getTaskStats, loadDashboard, practiceMode, previousWeeks, readOnlyMode,
  saveTask, student, subjects, tasks,
} from './data.js';
import './style.css';

const byId = (id) => document.getElementById(id);
const taskList = byId('task-list');
const emptyTasks = byId('empty-tasks');
const filters = document.querySelector('.filters');
const feedback = byId('task-feedback');
const saveMessage = byId('save-message');
const savingTasks = new Set();
const content = byId('main-content');
const dashboardContent = byId('dashboard-content');
const skeleton = byId('dashboard-skeleton');
const skeletonPanels = skeleton.querySelectorAll('.panel-grid > .panel');
const connectionState = byId('connection-state');
const connectionMessage = byId('connection-message');
const retryLoad = byId('retry-load');
const viewLinks = document.querySelectorAll('.section-nav a');
const panels = dashboardContent.querySelectorAll('.panel-grid > section');
const descriptions = {
  dashboard: 'Esto es lo que está pasando en tu semestre.',
  materias: 'Consulta tu calificación y avance por materia.',
  tareas: readOnlyMode ? 'Consulta el estado de tus entregas.' : 'Revisa tus entregas y marca las que ya completaste.',
  progreso: 'Revisa tu avance de las últimas semanas.',
};
const gradeFormat = new Intl.NumberFormat('es-MX', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

let activeFilter = 'pending';
let chart;

const filterTasks = {
  all: () => true,
  pending: (task) => !task.done,
  completed: (task) => task.done,
};

const emptyMessages = {
  all: 'Todavía no hay tareas registradas.',
  pending: 'Estás al día. No tienes tareas pendientes.',
  completed: 'Todavía no has completado ninguna tarea.',
};

const priorityStyles = { Alta: 'tone-warning', Media: 'tone-neutral', Baja: 'tone-success' };
const subjectIcons = {
  1: 'panels-top-left', 2: 'code-xml', 3: 'lightbulb',
  4: 'calculator', 5: 'atom', 6: 'languages',
};

function renderOverview() {
  const nameParts = student.name.split(' ');
  const semester = student.semester === 3 ? '3er semestre' : `Semestre ${student.semester}`;
  const mean = subjects.reduce((sum, subject) => sum + subject.grade, 0) / subjects.length;
  byId('student-name').textContent = student.name;
  byId('student-initials').textContent = nameParts.map((part) => part[0]).join('').slice(0, 2);
  byId('student-semester').textContent = `Estudiante · ${semester}`;
  byId('metric-semester').textContent = semester;
  byId('subject-total').textContent = subjects.length;
  byId('subject-count').textContent = subjects.length === 1 ? '1 materia' : `${subjects.length} materias`;
  byId('grade-average').textContent = subjects.length ? gradeFormat.format(mean) : '—';
}

function renderTaskMetrics({ pending, highPriority, completed, total, progress }) {
  const pendingLabel = pending === 1 ? '1 pendiente' : `${pending} pendientes`;
  byId('pending-total').textContent = pending;
  byId('task-count').textContent = pendingLabel;
  byId('priority-total').textContent = `${highPriority} de prioridad alta`;
  byId('weekly-progress').textContent = `${progress}%`;
  byId('completed-total').textContent = `${completed} de ${total} completadas`;
  byId('progress-value').textContent = `${progress}%`;
  byId('progress-caption').textContent = `${completed} de ${total} tareas completadas`;
  byId('semester-summary').textContent = `${progress}% de avance semanal`;
  byId('semester-bar').style.width = `${progress}%`;
}

function renderTasks() {
  const visibleTasks = tasks.filter(filterTasks[activeFilter]);
  const template = byId('task-template');
  const rows = visibleTasks.map((task) => {
    const row = template.content.firstElementChild.cloneNode(true);
    const checkbox = row.querySelector('input');
    const title = row.querySelector('strong');
    const detail = row.querySelector('small');
    const priority = row.querySelector('.priority');
    const subject = subjects.find((item) => item.id === task.subjectId);
    const due = task.dueLabel === 'Entregada' ? '' : task.dueLabel;
    let status = due || 'Sin fecha de ejemplo';
    if (task.done) status = due ? `${due} · Completada` : 'Completada';
    const priorityId = `task-priority-${task.id}`;

    checkbox.id = `task-${task.id}`;
    checkbox.dataset.taskId = task.id;
    checkbox.checked = task.done;
    checkbox.disabled = readOnlyMode;
    if (savingTasks.has(task.id)) checkbox.setAttribute('aria-disabled', 'true');
    checkbox.setAttribute('aria-labelledby', `task-title-${task.id}`);
    checkbox.setAttribute('aria-describedby', `task-detail-${task.id} ${priorityId}`);
    title.id = `task-title-${task.id}`;
    title.textContent = task.name;
    detail.id = `task-detail-${task.id}`;
    detail.textContent = `${subject?.name ?? 'Sin materia'} · ${status}`;
    priority.id = priorityId;
    priority.textContent = task.priority;
    priority.setAttribute('aria-label', `Prioridad ${task.priority.toLowerCase()}`);
    priority.classList.add(priorityStyles[task.priority] ?? 'tone-neutral');
    row.classList.toggle('is-complete', task.done);
    return row;
  });

  taskList.replaceChildren(...rows);
  taskList.hidden = rows.length === 0;
  emptyTasks.hidden = rows.length > 0;
  emptyTasks.textContent = emptyMessages[activeFilter];
  return rows.length;
}

function renderSubjects() {
  const template = byId('subject-template');
  const cards = subjects.map((subject) => {
    const card = template.content.firstElementChild.cloneNode(true);
    card.querySelector('i').dataset.lucide = subjectIcons[subject.id] ?? 'book-open';
    card.querySelector('h3').textContent = subject.name;
    card.querySelector('.subject-grade strong').textContent = gradeFormat.format(subject.grade);
    card.querySelector('.subject-detail strong').textContent = `${subject.progress}%`;
    card.querySelector('.progress-track span').style.width = `${subject.progress}%`;
    return card;
  });
  byId('subject-list').replaceChildren(...cards);
}

function renderActivity() {
  const icons = ['circle-check', 'plus', 'trending-up'];
  const tones = ['tone-success', '', 'tone-blue'];
  const template = byId('activity-template');
  const entries = activity.map((event, index) => {
    const entry = template.content.firstElementChild.cloneNode(true);
    entry.querySelector('i').dataset.lucide = icons[index] ?? 'info';
    if (tones[index]) entry.querySelector('.icon-tile').classList.add(tones[index]);
    entry.querySelector('strong').textContent = event.text;
    entry.querySelector('small').textContent = event.time;
    return entry;
  });
  byId('activity-list').replaceChildren(...entries);
}

const motion = matchMedia('(prefers-reduced-motion: reduce)');
let viewAnimation;

function revealView() {
  if (motion.matches) return;

  viewAnimation?.cancel();
  viewAnimation = dashboardContent.animate(
    [
      { opacity: 0.96, transform: 'translateY(3px)' },
      { opacity: 1, transform: 'none' },
    ],
    { duration: 180, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' },
  );
}

motion.addEventListener('change', () => viewAnimation?.cancel());

function createProgressChart(completed) {
  Chart.register(BarController, BarElement, CategoryScale, LinearScale, Tooltip);
  const styles = getComputedStyle(document.documentElement);
  const color = (token) => styles.getPropertyValue(token).trim();
  const font = { family: color('--font-body'), size: 12 };

  return new Chart(byId('weekly-chart'), {
    type: 'bar',
    data: {
      labels: [...previousWeeks, completed].map((_, index) => `Sem. ${index + 1}`),
      datasets: [{
        label: 'Tareas completadas',
        data: [...previousWeeks, completed],
        backgroundColor: [...previousWeeks.map(() => color('--color-chart-soft')), color('--color-primary')],
        borderRadius: 5,
        maxBarThickness: 54,
      }],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: false,
      layout: { padding: { top: 16 } },
      scales: {
        x: {
          grid: { display: false },
          border: { color: color('--color-border') },
          ticks: { color: color('--color-muted'), font, maxRotation: 0 },
        },
        y: {
          beginAtZero: true,
          suggestedMax: Math.max(tasks.length, ...previousWeeks),
          border: { display: false, dash: [3, 4] },
          grid: { color: color('--color-border'), drawTicks: false },
          ticks: { color: color('--color-muted'), font, precision: 0, padding: 8, maxTicksLimit: 6 },
        },
      },
    },
    plugins: [{
      id: 'barValues',
      afterDatasetsDraw(chart) {
        const { ctx, data } = chart;
        ctx.save();
        ctx.font = `600 12px ${font.family}`;
        ctx.fillStyle = color('--color-text');
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        chart.getDatasetMeta(0).data.forEach((bar, index) => {
          ctx.fillText(data.datasets[0].data[index], bar.x, bar.y - 7);
        });
        ctx.restore();
      },
    }],
  });
}

function renderChartSummary(completed) {
  const values = [...previousWeeks, completed];
  byId('chart-summary').textContent = values
    .map((value, index) => {
      const week = index === values.length - 1 ? `Semana actual (${index + 1})` : `Semana ${index + 1}`;
      return `${week}: ${value}`;
    })
    .join('. ') + '.';
}

function renderTaskState() {
  const stats = getTaskStats();
  renderTaskMetrics(stats);
  renderChartSummary(stats.completed);
  chart.data.datasets[0].data[previousWeeks.length] = stats.completed;
  chart.options.animation = motion.matches ? false : { duration: 190 };
  chart.update();
  renderTasks();
}

filters.addEventListener('click', (event) => {
  const button = event.target.closest('button[data-filter]');
  if (!button || button.dataset.filter === activeFilter) return;

  activeFilter = button.dataset.filter;
  filters.querySelector('[aria-pressed="true"]').setAttribute('aria-pressed', 'false');
  button.setAttribute('aria-pressed', 'true');
  const visible = renderTasks();
  feedback.textContent = visible === 0
    ? emptyMessages[activeFilter]
    : `${button.textContent}: ${visible === 1 ? '1 tarea' : `${visible} tareas`}.`;
});

taskList.addEventListener('change', async (event) => {
  const checkbox = event.target;
  const task = tasks.find((item) => item.id === Number(checkbox.dataset.taskId));
  if (!task) return;

  const desiredDone = checkbox.checked;
  checkbox.checked = task.done;
  if (savingTasks.has(task.id)) return;

  checkbox.setAttribute('aria-disabled', 'true');
  savingTasks.add(task.id);
  saveMessage.dataset.state = 'saving';
  saveMessage.textContent = 'Guardando cambios…';
  saveMessage.hidden = practiceMode;

  try {
    const saved = await saveTask(task, desiredDone);
    task.done = saved.done;
  } catch {
    saveMessage.dataset.state = 'error';
    saveMessage.textContent = 'No se pudo guardar la tarea. Vuelve a intentar.';
    saveMessage.hidden = false;
    return;
  } finally {
    savingTasks.delete(task.id);
    byId(checkbox.id)?.removeAttribute('aria-disabled');
    if (saveMessage.dataset.state === 'saving') saveMessage.hidden = savingTasks.size === 0 || practiceMode;
  }

  const activeCheckbox = taskList.contains(document.activeElement) ? document.activeElement : null;
  const position = activeCheckbox ? Array.from(taskList.children).indexOf(activeCheckbox.closest('li')) : -1;
  renderTaskState();

  // Si el filtro oculta la tarea, el foco pasa a la siguiente fila o al filtro activo.
  if (activeCheckbox) {
    const remaining = taskList.querySelectorAll('input');
    const focusTarget = byId(activeCheckbox.id)
      ?? remaining[Math.min(position, remaining.length - 1)]
      ?? filters.querySelector('[aria-pressed="true"]');
    focusTarget.focus();
  }

  const { pending } = getTaskStats();
  const action = task.done ? 'marcada como completada' : 'marcada como pendiente';
  feedback.textContent = `${task.name}, ${action}. ${pending === 1 ? 'Queda 1 tarea pendiente' : `Quedan ${pending} tareas pendientes`}.`;
});

function updateNavigation() {
  const current = Array.from(viewLinks).find((link) => link.hash === location.hash) ?? viewLinks[0];
  const view = current.hash.slice(1);
  const fullDashboard = view === 'dashboard';
  const label = current.textContent.trim();

  content.dataset.view = view;
  viewLinks.forEach((link) => link.removeAttribute('aria-current'));
  current.setAttribute('aria-current', 'page');
  byId('current-view').textContent = label;
  byId('greeting').textContent = fullDashboard && student ? `¡Hola, ${student.name.split(' ')[0]}!` : label;
  byId('view-description').textContent = descriptions[view];
  dashboardContent.querySelector('.metrics').hidden = !fullDashboard;
  panels.forEach((panel) => { panel.hidden = !fullDashboard && panel.id !== view; });
  byId('skeleton-metrics').hidden = !fullDashboard;
  skeletonPanels.forEach((panel) => { panel.hidden = !fullDashboard && panel.dataset.skeletonView !== view; });
  byId('progress-overview').hidden = view !== 'progreso';
  if (fullDashboard || view === 'progreso') chart?.resize();
}

window.addEventListener('hashchange', () => {
  const previousView = content.dataset.view;
  updateNavigation();
  window.scrollTo(0, 0);
  (dashboardContent.hidden ? content : byId('greeting')).focus({ preventScroll: true });
  if (!dashboardContent.hidden && content.dataset.view !== previousView) revealView();
});

document.querySelector('.skip-link').addEventListener('click', (event) => {
  event.preventDefault();
  content.focus();
});

const icons = {
  Atom, BookOpen, Calculator, CircleCheck, CodeXml, GraduationCap, Info, Languages,
  LayoutDashboard, Lightbulb, ListTodo, PanelsTopLeft, Plus, Star, TrendingUp,
};

async function startDashboard() {
  const retryHadFocus = document.activeElement === retryLoad;
  if (retryHadFocus) content.focus({ preventScroll: true });
  connectionMessage.textContent = 'Cargando el tablero…';
  retryLoad.hidden = true;
  connectionState.classList.toggle('sr-only', !practiceMode);
  skeleton.hidden = practiceMode;
  dashboardContent.setAttribute('aria-busy', 'true');

  try {
    await loadDashboard();
  } catch {
    skeleton.hidden = true;
    dashboardContent.setAttribute('aria-busy', 'false');
    connectionState.classList.remove('sr-only');
    connectionMessage.textContent = 'No se pudo cargar el tablero. Verifica que el servidor de Node.js esté iniciado.';
    retryLoad.hidden = false;
    if (retryHadFocus && document.activeElement === content) retryLoad.focus();
    return;
  }

  skeleton.hidden = true;
  connectionState.hidden = true;
  dashboardContent.hidden = false;
  const modeNote = byId('mode-note');
  if (practiceMode) modeNote.textContent = 'Modo de práctica · Los cambios duran hasta que recargas la página.';
  if (readOnlyMode) modeNote.textContent = 'Modo conectado · Solo lectura. Habilitarás el marcado en la segunda sesión.';
  modeNote.hidden = !practiceMode && !readOnlyMode;
  renderOverview();
  renderSubjects();
  renderActivity();
  const stats = getTaskStats();
  byId('week-count').textContent = `${previousWeeks.length + 1} semanas`;
  chart = createProgressChart(stats.completed);
  renderTaskMetrics(stats);
  renderChartSummary(stats.completed);
  renderTasks();
  updateNavigation();
  createIcons({ icons });
  dashboardContent.setAttribute('aria-busy', 'false');
  if (retryHadFocus && document.activeElement === content) byId('greeting').focus();
  if (!practiceMode) revealView();
}

retryLoad.addEventListener('click', startDashboard);
updateNavigation();
createIcons({ icons });
startDashboard();
