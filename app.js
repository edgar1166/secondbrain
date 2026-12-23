const STORAGE_KEY = "second-brain-v2";
const LEGACY_KEY = "second-brain-tasks";

const PALETTE = [
  { name: "red", color: "#ff6b6b" },
  { name: "sky", color: "#74c0f0" },
  { name: "gold", color: "#ffd43b" },
  { name: "blue", color: "#1e90ff" },
  { name: "violet", color: "#b197fc" },
  { name: "mint", color: "#54b894" },
];

const WEEKDAYS = ["ÐŸÐ½", "Ð’Ñ‚", "Ð¡Ñ€", "Ð§Ñ‚", "ÐŸÑ‚", "Ð¡Ð±", "Ð’Ñ"];

const SECTION_LABELS = {
  tasks: "Ð—Ð°Ð´Ð°Ñ‡Ð¸",
  calendar: "ÐšÐ°Ð»ÐµÐ½Ð´Ð°Ñ€ÑŒ",
  ideas: "Ð˜Ð´ÐµÐ¸",
  notes: "Ð—Ð°Ð¼ÐµÑ‚ÐºÐ¸",
  goals: "Ð¦ÐµÐ»Ð¸",
  gargantua: "Ð“Ð°Ñ€Ð³Ð°Ð½Ñ‚ÑŽÐ°",
};

const elements = {
  app: document.querySelector("#app"),
  sectionTitle: document.querySelector("#sectionTitle"),
  sectionBadge: document.querySelector("#sectionBadge"),
  headerDate: document.querySelector("#headerDate"),
  searchInput: document.querySelector("#searchInput"),
  activeCount: document.querySelector("#activeCount"),
  folderNav: document.querySelector("#folderNav"),
  folderCreator: document.querySelector("#folderCreator"),
  folderForm: document.querySelector("#folderForm"),
  folderInput: document.querySelector("#folderInput"),
  clearDone: document.querySelector("#clearDone"),
  quickTaskForm: document.querySelector("#quickTaskForm"),
  quickTaskInput: document.querySelector("#quickTaskInput"),
  quickTaskDate: document.querySelector("#quickTaskDate"),
  taskList: document.querySelector("#taskList"),
  emptyTasks: document.querySelector("#emptyTasks"),
  calendarTitle: document.querySelector("#calendarTitle"),
  calendarGrid: document.querySelector("#calendarGrid"),
  calendarPrev: document.querySelector("#calendarPrev"),
  calendarToday: document.querySelector("#calendarToday"),
  calendarNext: document.querySelector("#calendarNext"),
  details: document.querySelector("#taskDetails"),
  detailsClose: document.querySelector("#detailsClose"),
  detailsTitle: document.querySelector("#detailsTitle"),
  detailsDescription: document.querySelector("#detailsDescription"),
  detailsFolder: document.querySelector("#detailsFolder"),
  detailsDate: document.querySelector("#detailsDate"),
  subtaskInput: document.querySelector("#subtaskInput"),
  subtaskList: document.querySelector("#subtaskList"),
  detailsDelete: document.querySelector("#detailsDelete"),
  detailsSave: document.querySelector("#detailsSave"),
  ideaForm: document.querySelector("#ideaForm"),
  ideaInput: document.querySelector("#ideaInput"),
  ideaList: document.querySelector("#ideaList"),
  emptyIdeas: document.querySelector("#emptyIdeas"),
  quarterBlocks: document.querySelector("#quarterBlocks"),
  commonGoalForm: document.querySelector("#commonGoalForm"),
  commonGoalInput: document.querySelector("#commonGoalInput"),
  commonGoalList: document.querySelector("#commonGoalList"),
  emptyCommonGoals: document.querySelector("#emptyCommonGoals"),
  noteForm: document.querySelector("#noteForm"),
  noteTitle: document.querySelector("#noteTitle"),
  noteBody: document.querySelector("#noteBody"),
  noteList: document.querySelector("#noteList"),
  emptyNotes: document.querySelector("#emptyNotes"),
  cosmos: document.querySelector(".cosmos"),
  fullscreenButton: document.querySelector("#bh-fullscreen"),
  notesToggle: document.querySelector("#bh-notes-toggle"),
  tabs: document.querySelectorAll(".tab"),
  panels: document.querySelectorAll(".panel"),
};

const QUARTERS = [
  { id: 1, label: "I ÐºÐ²Ð°Ñ€Ñ‚Ð°Ð»", range: "1 ÑÐ½Ð²Ð°Ñ€Ñ â€” 31 Ð¼Ð°Ñ€Ñ‚Ð°" },
  { id: 2, label: "II ÐºÐ²Ð°Ñ€Ñ‚Ð°Ð»", range: "1 Ð°Ð¿Ñ€ÐµÐ»Ñ â€” 30 Ð¸ÑŽÐ½Ñ" },
  { id: 3, label: "III ÐºÐ²Ð°Ñ€Ñ‚Ð°Ð»", range: "1 Ð¸ÑŽÐ»Ñ â€” 30 ÑÐµÐ½Ñ‚ÑÐ±Ñ€Ñ" },
  { id: 4, label: "IV ÐºÐ²Ð°Ñ€Ñ‚Ð°Ð»", range: "1 Ð¾ÐºÑ‚ÑÐ±Ñ€Ñ â€” 31 Ð´ÐµÐºÐ°Ð±Ñ€Ñ" },
];

let state = loadState();
let calendarCursor = new Date();
let activeTaskId = null;
let activeFolderId = "all";
let searchQuery = "";

function quarterOfMonth(monthIndex) {
  return Math.floor(monthIndex / 3) + 1;
}

function currentQuarter() {
  return quarterOfMonth(new Date().getMonth());
}

function quarterFromDate(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return currentQuarter();
  return quarterOfMonth(date.getMonth());
}

function makeId(prefix) {
  return `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function makeFolder(name, index = 0) {
  const style = PALETTE[index % PALETTE.length];
  return {
    id: makeId("folder"),
    name,
    color: style.name,
    createdAt: new Date().toISOString(),
  };
}

function dateKey(year, monthIndex, day) {
  return `${year}-${String(monthIndex + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function normalizeDate(value) {
  if (!value) return "";
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return dateKey(date.getFullYear(), date.getMonth(), date.getDate());
}

function normalizeSubtask(subtask) {
  return {
    id: subtask.id || makeId("sub"),
    text: String(subtask.text || ""),
    done: Boolean(subtask.done),
  };
}

function normalizeTask(task) {
  return {
    ...task,
    text: String(task.text || ""),
    description: task.description || "",
    date: normalizeDate(task.date || task.due),
    done: Boolean(task.done),
    createdAt: task.createdAt || new Date().toISOString(),
    subtasks: Array.isArray(task.subtasks) ? task.subtasks.map(normalizeSubtask) : [],
  };
}

function normalizeIdea(idea) {
  const source = idea && typeof idea === "object" ? idea : { text: String(idea || "") };
  return {
    id: source.id || makeId("idea"),
    text: String(source.text || ""),
    createdAt: source.createdAt || new Date().toISOString(),
  };
}

function normalizeGoal(goal) {
  const source = goal && typeof goal === "object" ? goal : { text: String(goal || "") };
  const createdAt = source.createdAt || new Date().toISOString();
  const parsedQuarter = Number(source.quarter);
  const quarter = source.quarter === null
    ? null
    : [1, 2, 3, 4].includes(parsedQuarter) ? parsedQuarter : quarterFromDate(createdAt);
  return {
    id: source.id || makeId("goal"),
    text: String(source.text || ""),
    createdAt,
    quarter,
    subtasks: Array.isArray(source.subtasks) ? source.subtasks.map(normalizeSubtask) : [],
  };
}

function normalizeNote(note) {
  const source = note && typeof note === "object" ? note : { title: String(note || "") };
  return {
    id: source.id || makeId("note"),
    title: String(source.title || ""),
    body: String(source.body || source.text || ""),
    createdAt: source.createdAt || new Date().toISOString(),
  };
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.folders) && Array.isArray(parsed.tasks)) {
        return {
          folders: parsed.folders.length ? parsed.folders : [makeFolder("ÐžÐ±Ñ‰ÐµÐµ")],
          tasks: parsed.tasks.map(normalizeTask),
          ideas: Array.isArray(parsed.ideas) ? parsed.ideas.map(normalizeIdea) : [],
          goals: Array.isArray(parsed.goals) ? parsed.goals.map(normalizeGoal) : [],
          notes: Array.isArray(parsed.notes) ? parsed.notes.map(normalizeNote) : [],
        };
      }
    }

    const legacy = localStorage.getItem(LEGACY_KEY);
    if (legacy) {
      const oldTasks = JSON.parse(legacy);
      if (Array.isArray(oldTasks)) {
        const folder = makeFolder("ÐžÐ±Ñ‰ÐµÐµ");
        localStorage.removeItem(LEGACY_KEY);
        return {
          folders: [folder],
          tasks: oldTasks.map((task) => normalizeTask({ ...task, folderId: folder.id })),
          ideas: [],
          goals: [],
          notes: [],
        };
      }
    }
  } catch {
    // Ð‘Ð¸Ñ‚Ñ‹Ðµ Ð´Ð°Ð½Ð½Ñ‹Ðµ Ð½Ðµ Ð»Ð¾Ð¼Ð°ÑŽÑ‚ Ð¿Ñ€Ð¸Ð»Ð¾Ð¶ÐµÐ½Ð¸Ðµ â€” Ð½Ð°Ñ‡Ð½Ñ‘Ð¼ Ñ Ñ‡Ð¸ÑÑ‚Ð¾Ð³Ð¾ ÑÐ¾ÑÑ‚Ð¾ÑÐ½Ð¸Ñ.
  }

  return { folders: [makeFolder("ÐžÐ±Ñ‰ÐµÐµ")], tasks: [], ideas: [], goals: [], notes: [] };
}

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Storage may be unavailable or full; keep the in-memory state working.
  }
}

function paletteFor(folder) {
  return PALETTE.find((item) => item.name === folder.color) || PALETTE[0];
}

function folderName(task) {
  return state.folders.find((folder) => folder.id === task.folderId)?.name || "Ð‘ÐµÐ· ÑÐ¿Ð¸ÑÐºÐ°";
}



function formatTaskDate(value) {
  if (!value) return "";
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("ru-RU", { day: "numeric", month: "short" });
}

function escapeHtml(text) {
  return String(text ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function activeTaskCount() {
  return state.tasks.filter((task) => !task.done).length;
}

function visibleTasks() {
  return state.tasks.filter((task) => {
    if (activeFolderId !== "all" && task.folderId !== activeFolderId) return false;
    if (!searchQuery) return true;
    const haystack = [
      task.text,
      task.description,
      folderName(task),
      ...task.subtasks.map((subtask) => subtask.text),
    ]
      .join(" ")
      .toLowerCase();
    return haystack.includes(searchQuery);
  });
}

function folderIcon() {
  return `<svg class="icon folder-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Z"/></svg>`;
}

function renderFolderNav() {
  elements.folderNav.innerHTML = state.folders
    .map((folder) => {
      const count = state.tasks.filter(
        (task) => task.folderId === folder.id && !task.done
      ).length;
      const active = activeFolderId === folder.id;
      return `
        <div class="folder-row">
          <button class="nav-item folder-item ${active ? "active" : ""}" type="button"
            data-action="select-folder" data-folder-id="${folder.id}" aria-pressed="${active}">
            ${folderIcon()}
            <span>${escapeHtml(folder.name)}</span>
            <span class="count">${count}</span>
          </button>
          <button class="folder-remove" type="button" data-action="delete-folder"
            data-folder-id="${folder.id}" aria-label="Ð£Ð´Ð°Ð»Ð¸Ñ‚ÑŒ ÑÐ¿Ð¸ÑÐ¾Ðº Â«${escapeHtml(folder.name)}Â»">Ã—</button>
        </div>`;
    })
    .join("");
}

function taskHtml(task) {
  const doneSubtasks = task.subtasks.filter((subtask) => subtask.done).length;
  const meta = [];

  if (task.date) {
    meta.push(`
      <span>
        <svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="17" rx="2"/><line x1="3" y1="10" x2="21" y2="10"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="16" y1="2" x2="16" y2="6"/></svg>
        ${escapeHtml(formatTaskDate(task.date))}
      </span>`);
  }

  if (task.subtasks.length) {
    meta.push(`
      <span><span class="pill">${doneSubtasks}</span>${doneSubtasks} Ð¸Ð· ${task.subtasks.length} Ð¿Ð¾Ð´Ð·Ð°Ð´Ð°Ñ‡</span>`);
  }

  meta.push(`
    <span>
      ${folderIcon()}
      ${escapeHtml(folderName(task))}
    </span>`);

  return `
    <li class="task ${task.done ? "is-done" : ""} ${activeTaskId === task.id ? "selected" : ""}"
      data-task-id="${task.id}">
      <div class="task-row">
        <input type="checkbox" class="cb" data-action="toggle-task" data-task-id="${task.id}"
          ${task.done ? "checked" : ""} aria-label="ÐžÑ‚Ð¼ÐµÑ‚Ð¸Ñ‚ÑŒ Ð·Ð°Ð´Ð°Ñ‡Ñƒ Â«${escapeHtml(task.text)}Â»" />
        <span class="title">${escapeHtml(task.text)}</span>
        <svg class="icon chev" viewBox="0 0 24 24" aria-hidden="true"><polyline points="9 18 15 12 9 6"/></svg>
      </div>
      <div class="meta">${meta.join("")}</div>
    </li>`;
}

function renderTasks() {
  const tasks = visibleTasks();
  elements.taskList.innerHTML = tasks.map(taskHtml).join("");
  elements.emptyTasks.hidden = tasks.length > 0;
}

function refreshCounter() {
  const count = activeTaskCount();
  elements.activeCount.textContent = String(count);
  elements.activeCount.hidden = count === 0;
}

function updateSectionHeader() {
  const tab = document.querySelector(".tab.is-active")?.dataset.tab || "tasks";
  elements.sectionTitle.textContent = SECTION_LABELS[tab] || "";

  let badge = 0;
  if (tab === "tasks") badge = activeTaskCount();
  if (tab === "calendar") badge = state.tasks.filter((task) => task.date).length;
  if (tab === "goals") badge = state.goals.length;
  elements.sectionBadge.textContent = String(badge);
  elements.sectionBadge.hidden = tab === "gargantua" || tab === "ideas" || tab === "notes";

  elements.headerDate.textContent = new Date().toLocaleDateString("ru-RU", {
    day: "numeric",
    month: "long",
  });
}

window.refreshSecondBrainHeader = updateSectionHeader;

function tasksGroupedByDate() {
  const grouped = new Map();
  for (const task of state.tasks) {
    if (!task.date) continue;
    if (!grouped.has(task.date)) grouped.set(task.date, []);
    grouped.get(task.date).push(task);
  }
  return grouped;
}

function renderCalendar() {
  const year = calendarCursor.getFullYear();
  const month = calendarCursor.getMonth();
  const today = new Date();
  const grouped = tasksGroupedByDate();

  const formatter = new Intl.DateTimeFormat("ru-RU", { month: "long", year: "numeric" });
  const title = formatter.format(calendarCursor).replace(/\s*Ð³\.?\s*$/, "");
  elements.calendarTitle.textContent = title.charAt(0).toUpperCase() + title.slice(1);

  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const startOffset = (new Date(year, month, 1).getDay() + 6) % 7;

  let html = "";
  for (let i = 0; i < startOffset; i += 1) {
    html += '<div class="day-card is-empty" aria-hidden="true"></div>';
  }

  for (let day = 1; day <= daysInMonth; day += 1) {
    const weekdayIndex = (startOffset + day - 1) % 7;
    const isToday =
      year === today.getFullYear() && month === today.getMonth() && day === today.getDate();
    const dayTasks = grouped.get(dateKey(year, month, day)) || [];
    const chips = dayTasks
      .slice(0, 3)
      .map(
        (task) => `
          <button class="day-task-chip ${task.done ? "is-done" : ""}" type="button"
            data-action="open-task" data-task-id="${task.id}"
            title="${escapeHtml(task.text)}">${escapeHtml(task.text)}</button>`
      )
      .join("");
    const more =
      dayTasks.length > 3 ? `<span class="day-more">+ ÐµÑ‰Ñ‘ ${dayTasks.length - 3}</span>` : "";

    html += `
      <div class="day-card ${isToday ? "is-today" : ""}" aria-label="${day} ${WEEKDAYS[weekdayIndex]}">
        <div class="day-top">
          <span class="day-name">${WEEKDAYS[weekdayIndex]}</span>
          <span class="day-number">${day}</span>
        </div>
        <div class="day-tasks">${chips}${more}</div>
        <span class="day-tag">${isToday ? "Ð¡ÐµÐ³Ð¾Ð´Ð½Ñ" : ""}</span>
      </div>`;
  }

  elements.calendarGrid.innerHTML = html;
}

function renderIdeas() {
  elements.ideaList.innerHTML = state.ideas
    .map(
      (idea) => `
        <li class="simple-item">
          <span class="simple-text">${escapeHtml(idea.text)}</span>
          <button class="folder-remove simple-remove" type="button" data-action="delete-idea"
            data-idea-id="${idea.id}" aria-label="Ð£Ð´Ð°Ð»Ð¸Ñ‚ÑŒ Ð¸Ð´ÐµÑŽ">Ã—</button>
        </li>`
    )
    .join("");
  elements.emptyIdeas.hidden = state.ideas.length > 0;
}

let quarterBlocksBuilt = false;

function buildQuarterBlocks() {
  if (quarterBlocksBuilt) return;
  elements.quarterBlocks.innerHTML = QUARTERS.map(
    (quarter) => `
      <section class="quarter-block ${quarter.id === currentQuarter() ? "is-current" : ""}" data-quarter="${quarter.id}" aria-label="${escapeHtml(quarter.label)}">
        <div class="quarter-head">
          <h3 class="quarter-title">${escapeHtml(quarter.label)}</h3>
          <span class="quarter-range">${escapeHtml(quarter.range)}</span>
          <span class="quarter-count"></span>
        </div>
        <form class="add-task idea-form quarter-goal-form" data-quarter="${quarter.id}" autocomplete="off">
          <input class="add-task-input quarter-goal-input" type="text" maxlength="280" placeholder="Ð—Ð°Ð¿Ð¸ÑÐ°Ñ‚ÑŒ Ñ†ÐµÐ»ÑŒ..." aria-label="ÐÐ¾Ð²Ð°Ñ Ñ†ÐµÐ»ÑŒ Ð² ${escapeHtml(quarter.label)}" />
          <button class="add-task-button" type="submit" aria-label="Ð”Ð¾Ð±Ð°Ð²Ð¸Ñ‚ÑŒ Ñ†ÐµÐ»ÑŒ Ð² ${escapeHtml(quarter.label)}">+</button>
        </form>
        <div class="simple-list goals-list quarter-goal-list" data-quarter="${quarter.id}"></div>
        <p class="folder-empty quarter-empty" data-quarter="${quarter.id}" hidden>Ð¦ÐµÐ»ÐµÐ¹ Ð¿Ð¾ÐºÐ° Ð½ÐµÑ‚.</p>
      </section>`
  ).join("");
  elements.quarterBlocks.querySelectorAll(".quarter-goal-list").forEach((container) => bindGoalList(container, false));
  quarterBlocksBuilt = true;
}

function renderQuarters() {
  buildQuarterBlocks();
  QUARTERS.forEach((quarter) => {
    const block = elements.quarterBlocks.querySelector(`.quarter-block[data-quarter="${quarter.id}"]`);
    if (!block) return;
    const goals = state.goals.filter((goal) => goal.quarter === quarter.id);
    block.querySelector(".quarter-count").textContent = String(goals.length);
    renderGoalRows(
      block.querySelector(".quarter-goal-list"),
      goals,
      block.querySelector(".quarter-empty"),
      false
    );
  });
}

function renderGoalSubtasks(goal) {
  if (!goal.subtasks.length) {
    return '<p class="goal-subtasks-empty">ÐŸÐ¾Ð´Ð·Ð°Ð´Ð°Ñ‡ Ð¿Ð¾ÐºÐ° Ð½ÐµÑ‚.</p>';
  }
  return goal.subtasks
    .map(
      (subtask) => `
        <div class="subtask goal-subtask ${subtask.done ? "is-done" : ""}" data-goal-id="${goal.id}" data-subtask-id="${subtask.id}">
          <input type="checkbox" class="cb" ${subtask.done ? "checked" : ""} aria-label="ÐžÑ‚Ð¼ÐµÑ‚Ð¸Ñ‚ÑŒ Ð¿Ð¾Ð´Ð·Ð°Ð´Ð°Ñ‡Ñƒ Â«${escapeHtml(subtask.text)}Â»" />
          <span>${escapeHtml(subtask.text)}</span>
          <button class="subtask-delete" type="button" data-action="delete-goal-subtask" aria-label="Ð£Ð´Ð°Ð»Ð¸Ñ‚ÑŒ Ð¿Ð¾Ð´Ð·Ð°Ð´Ð°Ñ‡Ñƒ">Ã—</button>
        </div>`
    )
    .join("");
}

function renderGoalItem(goal, withSubtasks = true) {
  const subtasks = withSubtasks
    ? `
      <div class="goal-subtasks">
        ${renderGoalSubtasks(goal)}
      </div>
      <form class="goal-subtask-form" data-goal-id="${goal.id}" autocomplete="off">
        <input class="field goal-subtask-input" type="text" maxlength="240" placeholder="Ð”Ð¾Ð±Ð°Ð²Ð¸Ñ‚ÑŒ Ð¿Ð¾Ð´Ð·Ð°Ð´Ð°Ñ‡Ñƒ" aria-label="Ð”Ð¾Ð±Ð°Ð²Ð¸Ñ‚ÑŒ Ð¿Ð¾Ð´Ð·Ð°Ð´Ð°Ñ‡Ñƒ" />
        <button class="add-task-button" type="submit" aria-label="Ð”Ð¾Ð±Ð°Ð²Ð¸Ñ‚ÑŒ Ð¿Ð¾Ð´Ð·Ð°Ð´Ð°Ñ‡Ñƒ">+</button>
      </form>`
    : "";
  return `
    <div class="simple-item goal-item ${withSubtasks ? "" : "goal-item-plain"}" data-goal-id="${goal.id}">
      <div class="goal-item-head">
        <span class="simple-text">${escapeHtml(goal.text)}</span>
        <button class="folder-remove simple-remove" type="button" data-action="delete-goal"
          data-goal-id="${goal.id}" aria-label="Ð£Ð´Ð°Ð»Ð¸Ñ‚ÑŒ Ñ†ÐµÐ»ÑŒ">Ã—</button>
      </div>
      ${subtasks}
    </div>`;
}

function renderGoalRows(container, goals, emptyElement, withSubtasks = true) {
  container.innerHTML = goals.map((goal) => renderGoalItem(goal, withSubtasks)).join("");
  emptyElement.hidden = goals.length > 0;
}

function renderCommonGoals() {
  renderGoalRows(
    elements.commonGoalList,
    state.goals.filter((goal) => goal.quarter === null),
    elements.emptyCommonGoals
  );
}

function renderNotes() {
  elements.noteList.innerHTML = state.notes
    .map(
      (note) => `
        <article class="note-card">
          <div class="note-card-head">
            <h3 class="note-title">${escapeHtml(note.title)}</h3>
            <button class="folder-remove simple-remove" type="button" data-action="delete-note"
              data-note-id="${note.id}" aria-label="Ð£Ð´Ð°Ð»Ð¸Ñ‚ÑŒ Ð·Ð°Ð¼ÐµÑ‚ÐºÑƒ">Ã—</button>
          </div>
          ${note.body ? `<p class="note-body">${escapeHtml(note.body)}</p>` : ""}
        </article>`
    )
    .join("");
  elements.emptyNotes.hidden = state.notes.length > 0;
}

const REMOTE_TASKS_URL = "data/tasks.json";
let remoteTasksSignature = "";

function normalizeRemoteTask(task) {
  const text = String(task?.text || "").trim();
  if (!text) return null;
  const fallbackFolder = state.folders[0]?.id || makeFolder("Общее").id;
  if (!state.folders.some((f) => f.id === fallbackFolder)) {
    state.folders.unshift({ id: fallbackFolder, name: "Общее", color: PALETTE[0].name, createdAt: new Date().toISOString() });
  }
  return normalizeTask({
    id: task.id || makeId("task"),
    folderId: task.folderId && state.folders.some((f) => f.id === task.folderId) ? task.folderId : fallbackFolder,
    text,
    description: task.description || "",
    date: normalizeDate(task.date || task.due || ""),
    done: Boolean(task.done),
    createdAt: task.createdAt || new Date().toISOString(),
    subtasks: Array.isArray(task.subtasks) ? task.subtasks : [],
  });
}

function mergeRemoteTasks(remoteTasks) {
  if (!Array.isArray(remoteTasks)) return false;
  const byId = new Map(state.tasks.map((t) => [t.id, t]));
  let changed = false;
  for (const raw of remoteTasks) {
    const task = normalizeRemoteTask(raw);
    if (!task) continue;
    if (!byId.has(task.id)) {
      state.tasks.push(task);
      byId.set(task.id, task);
      changed = true;
    }
  }
  if (changed) {
    state.tasks.sort((a, b) => String(b.createdAt || "").localeCompare(String(a.createdAt || "")));
    saveState();
  }
  return changed;
}

async function syncRemoteTasks() {
  try {
    const res = await fetch(`${REMOTE_TASKS_URL}?t=${Date.now()}`, { cache: "no-store" });
    if (!res.ok) return;
    const payload = await res.json();
    const list = Array.isArray(payload) ? payload : payload.tasks;
    if (!Array.isArray(list)) return;
    const sig = JSON.stringify(list.map((t) => t?.id || t));
    if (sig === remoteTasksSignature) return;
    remoteTasksSignature = sig;
    const changed = mergeRemoteTasks(list);
    if (changed) refreshAllViews();
  } catch {
    // remote sync is optional
  }
}

function refreshAllViews() {
  renderFolderNav();
  renderTasks();
  renderCalendar();
  renderIdeas();
  renderQuarters();
  renderCommonGoals();
  renderNotes();
  refreshCounter();
  updateSectionHeader();
  if (window.refreshBlackHoleNotes) window.refreshBlackHoleNotes();
}

function populateDetailsFolder(selectedId) {
  elements.detailsFolder.innerHTML = state.folders
    .map((folder) => `<option value="${folder.id}">${escapeHtml(folder.name)}</option>`)
    .join("");
  elements.detailsFolder.value = selectedId || state.folders[0]?.id || "";
}

function renderSubtasks(task) {
  if (!task.subtasks.length) {
    elements.subtaskList.innerHTML = '<p class="folder-empty">ÐŸÐ¾Ð´Ð·Ð°Ð´Ð°Ñ‡ Ð¿Ð¾ÐºÐ° Ð½ÐµÑ‚.</p>';
    return;
  }

  elements.subtaskList.innerHTML = task.subtasks
    .map(
      (subtask) => `
        <div class="subtask ${subtask.done ? "is-done" : ""}" data-subtask-id="${subtask.id}">
          <input type="checkbox" class="cb" ${subtask.done ? "checked" : ""}
            aria-label="ÐžÑ‚Ð¼ÐµÑ‚Ð¸Ñ‚ÑŒ Ð¿Ð¾Ð´Ð·Ð°Ð´Ð°Ñ‡Ñƒ Â«${escapeHtml(subtask.text)}Â»" />
          <span>${escapeHtml(subtask.text)}</span>
          <button class="subtask-delete" type="button" data-action="delete-subtask"
            data-subtask-id="${subtask.id}" aria-label="Ð£Ð´Ð°Ð»Ð¸Ñ‚ÑŒ Ð¿Ð¾Ð´Ð·Ð°Ð´Ð°Ñ‡Ñƒ">Ã—</button>
        </div>`
    )
    .join("");
}

function activeTask() {
  return state.tasks.find((task) => task.id === activeTaskId) || null;
}

function openDetails(id) {
  const task = state.tasks.find((item) => item.id === id);
  if (!task) return;

  activeTaskId = id;
  elements.detailsTitle.value = task.text;
  elements.detailsDescription.value = task.description || "";
  elements.detailsDate.value = task.date || "";
  const folderId = state.folders.some((f) => f.id === task.folderId) ? task.folderId : (state.folders[0]?.id || "");
  if (folderId !== task.folderId && folderId) {
    task.folderId = folderId;
    saveState();
  }
  populateDetailsFolder(task.folderId);
  renderSubtasks(task);

  elements.details.setAttribute("aria-hidden", "false");
  elements.app.classList.add("open");
  renderTasks();
  requestAnimationFrame(() => elements.detailsTitle.focus());
}

function closeDetails() {
  if (!activeTaskId) return;
  activeTaskId = null;
  elements.app.classList.remove("open");
  elements.details.setAttribute("aria-hidden", "true");
  renderTasks();
}

function activateTab(target) {
  elements.tabs.forEach((item) => {
    const isActive = item.dataset.tab === target;
    item.classList.toggle("is-active", isActive);
    item.setAttribute("aria-selected", String(isActive));
  });

  elements.panels.forEach((panel) => {
    const isActive = panel.dataset.panel === target;
    panel.classList.toggle("is-active", isActive);
    panel.hidden = !isActive;
  });

  updateSectionHeader();

  if (target === "gargantua") {
    if (!window.blackHoleInitialized) {
      window.blackHoleInitialized = true;
      requestAnimationFrame(() => {
        if (window.initBlackHole) window.initBlackHole();
        if (window.refreshBlackHoleNotes) window.refreshBlackHoleNotes();
      });
    } else if (window.refreshBlackHoleNotes) {
      window.refreshBlackHoleNotes();
    }
  }

  if (target === "calendar") renderCalendar();
}

elements.tabs.forEach((tab) => {
  tab.addEventListener("click", () => {
    if (tab.dataset.tab === "tasks") activeFolderId = "all";
    activateTab(tab.dataset.tab);
    if (tab.dataset.tab === "tasks") refreshAllViews();
  });
});

elements.searchInput.addEventListener("input", () => {
  searchQuery = elements.searchInput.value.trim().toLowerCase();
  renderTasks();
});

elements.folderForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const name = elements.folderInput.value.trim();
  if (!name) return;

  const folder = makeFolder(name, state.folders.length);
  state.folders.push(folder);
  activeFolderId = folder.id;
  saveState();
  elements.folderInput.value = "";
  elements.folderCreator.open = false;
  if (activeTaskId) populateDetailsFolder(elements.detailsFolder.value || folder.id);
  activateTab("tasks");
  refreshAllViews();
});

elements.folderNav.addEventListener("click", (event) => {
  const remove = event.target.closest('[data-action="delete-folder"]');
  if (remove) {
    const folderId = remove.dataset.folderId;
    const folder = state.folders.find((item) => item.id === folderId);
    if (!folder) return;
    if (state.folders.length === 1) {
      alert("ÐÐµÐ»ÑŒÐ·Ñ ÑƒÐ´Ð°Ð»Ð¸Ñ‚ÑŒ Ð¿Ð¾ÑÐ»ÐµÐ´Ð½Ð¸Ð¹ ÑÐ¿Ð¸ÑÐ¾Ðº.");
      return;
    }
    const count = state.tasks.filter((task) => task.folderId === folderId).length;
    const warning = count ? ` Ð¸ ${count} Ð·Ð°Ð´Ð°Ñ‡(Ð¸) Ð² Ð½ÐµÐ¹` : "";
    if (!confirm(`Ð£Ð´Ð°Ð»Ð¸Ñ‚ÑŒ ÑÐ¿Ð¸ÑÐ¾Ðº Â«${folder.name}Â»${warning}?`)) return;

    state.folders = state.folders.filter((item) => item.id !== folderId);
    state.tasks = state.tasks.filter((task) => task.folderId !== folderId);
    if (activeFolderId === folderId) activeFolderId = "all";
    if (activeTaskId && !state.tasks.some((task) => task.id === activeTaskId)) {
      closeDetails();
    } else if (activeTaskId) {
      const current = activeTask();
      if (current) populateDetailsFolder(current.folderId);
    }
    saveState();
    refreshAllViews();
    return;
  }

  const button = event.target.closest('[data-action="select-folder"]');
  if (!button) return;
  activeFolderId = activeFolderId === button.dataset.folderId ? "all" : button.dataset.folderId;
  activateTab("tasks");
  refreshAllViews();
});

if (elements.clearDone) {
  elements.clearDone.addEventListener("click", () => {
    state.tasks = state.tasks.filter((task) => !task.done);
    if (activeTaskId && !state.tasks.some((task) => task.id === activeTaskId)) {
      closeDetails();
    } else if (activeTaskId) {
      const current = activeTask();
      if (current) populateDetailsFolder(current.folderId);
    }
    saveState();
    refreshAllViews();
  });
}

elements.quickTaskForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const text = elements.quickTaskInput.value.trim();
  if (!text) return;

  const folderId =
    activeFolderId !== "all" ? activeFolderId : state.folders[0]?.id || "";
  if (!folderId) return;

  state.tasks.unshift({
    id: makeId("task"),
    folderId,
    text,
    description: "",
    date: normalizeDate(elements.quickTaskDate.value),
    done: false,
    createdAt: new Date().toISOString(),
    subtasks: [],
  });

  saveState();
  elements.quickTaskInput.value = "";
  elements.quickTaskDate.value = "";
  refreshAllViews();
  elements.quickTaskInput.focus();
});

elements.taskList.addEventListener("click", (event) => {
  if (event.target.closest('input[data-action="toggle-task"]')) return;
  const item = event.target.closest(".task");
  if (!item) return;

  if (activeTaskId === item.dataset.taskId && elements.app.classList.contains("open")) {
    closeDetails();
    return;
  }
  openDetails(item.dataset.taskId);
});

elements.taskList.addEventListener("change", (event) => {
  const checkbox = event.target.closest('input[data-action="toggle-task"]');
  if (!checkbox) return;

  const task = state.tasks.find((item) => item.id === checkbox.dataset.taskId);
  if (!task) return;
  task.done = checkbox.checked;
  task.updatedAt = new Date().toISOString();
  saveState();
  refreshAllViews();
});

elements.calendarGrid.addEventListener("click", (event) => {
  const button = event.target.closest('[data-action="open-task"]');
  if (button) openDetails(button.dataset.taskId);
});

elements.calendarPrev.addEventListener("click", () => {
  calendarCursor = new Date(calendarCursor.getFullYear(), calendarCursor.getMonth() - 1, 1);
  renderCalendar();
  updateSectionHeader();
});

elements.calendarNext.addEventListener("click", () => {
  calendarCursor = new Date(calendarCursor.getFullYear(), calendarCursor.getMonth() + 1, 1);
  renderCalendar();
  updateSectionHeader();
});

elements.calendarToday.addEventListener("click", () => {
  calendarCursor = new Date();
  renderCalendar();
  updateSectionHeader();
});

elements.ideaForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const text = elements.ideaInput.value.trim();
  if (!text) return;
  state.ideas.unshift({ id: makeId("idea"), text, createdAt: new Date().toISOString() });
  saveState();
  elements.ideaInput.value = "";
  refreshAllViews();
  elements.ideaInput.focus();
});

elements.ideaList.addEventListener("click", (event) => {
  const button = event.target.closest('[data-action="delete-idea"]');
  if (!button) return;
  state.ideas = state.ideas.filter((idea) => idea.id !== button.dataset.ideaId);
  saveState();
  refreshAllViews();
});

function addGoal(input, quarter) {
  const text = input.value.trim();
  if (!text) return;
  state.goals.unshift({
    id: makeId("goal"),
    text,
    quarter,
    createdAt: new Date().toISOString(),
    subtasks: [],
  });
  saveState();
  input.value = "";
  refreshAllViews();
  input.focus();
}

elements.quarterBlocks.addEventListener("submit", (event) => {
  const form = event.target.closest(".quarter-goal-form");
  if (!form) return;
  event.preventDefault();
  addGoal(form.querySelector(".quarter-goal-input"), Number(form.dataset.quarter));
});

elements.commonGoalForm.addEventListener("submit", (event) => {
  event.preventDefault();
  addGoal(elements.commonGoalInput, null);
});

function bindGoalList(container, withSubtasks = true) {
  container.addEventListener("click", (event) => {
    const deleteGoal = event.target.closest('[data-action="delete-goal"]');
    if (deleteGoal) {
      state.goals = state.goals.filter((goal) => goal.id !== deleteGoal.dataset.goalId);
      saveState();
      refreshAllViews();
      return;
    }

    if (!withSubtasks) return;
    const deleteSubtask = event.target.closest('[data-action="delete-goal-subtask"]');
    if (!deleteSubtask) return;
    const row = deleteSubtask.closest(".goal-subtask");
    const goal = state.goals.find((item) => item.id === row?.dataset.goalId);
    if (!goal) return;
    goal.subtasks = goal.subtasks.filter((subtask) => subtask.id !== row.dataset.subtaskId);
    saveState();
    refreshAllViews();
  });

  if (!withSubtasks) return;

  container.addEventListener("submit", (event) => {
    const form = event.target.closest(".goal-subtask-form");
    if (!form) return;
    event.preventDefault();
    const goal = state.goals.find((item) => item.id === form.dataset.goalId);
    if (!goal) return;
    const input = form.querySelector(".goal-subtask-input");
    const text = input.value.trim();
    if (!text) return;
    goal.subtasks.push({ id: makeId("sub"), text, done: false });
    saveState();
    refreshAllViews();
    const refreshed = container.querySelector(`.goal-subtask-form[data-goal-id="${goal.id}"] .goal-subtask-input`);
    if (refreshed) refreshed.focus();
  });

  container.addEventListener("change", (event) => {
    const checkbox = event.target.closest('.goal-subtask input[type="checkbox"]');
    if (!checkbox) return;
    const row = checkbox.closest(".goal-subtask");
    const goal = state.goals.find((item) => item.id === row?.dataset.goalId);
    if (!goal) return;
    const subtask = goal.subtasks.find((item) => item.id === row.dataset.subtaskId);
    if (!subtask) return;
    subtask.done = checkbox.checked;
    saveState();
    refreshAllViews();
  });
}

bindGoalList(elements.commonGoalList);

elements.noteForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const title = elements.noteTitle.value.trim();
  if (!title) return;
  state.notes.unshift({
    id: makeId("note"),
    title,
    body: elements.noteBody.value.trim(),
    createdAt: new Date().toISOString(),
  });
  saveState();
  elements.noteTitle.value = "";
  elements.noteBody.value = "";
  refreshAllViews();
  elements.noteTitle.focus();
});

elements.noteList.addEventListener("click", (event) => {
  const button = event.target.closest('[data-action="delete-note"]');
  if (!button) return;
  state.notes = state.notes.filter((note) => note.id !== button.dataset.noteId);
  saveState();
  refreshAllViews();
});

elements.detailsClose.addEventListener("click", closeDetails);

elements.detailsTitle.addEventListener("keydown", (event) => {
  if (event.key === "Enter") {
    event.preventDefault();
    elements.detailsSave.click();
  }
});

elements.detailsSave.addEventListener("click", () => {
  const task = activeTask();
  if (!task) return;

  const title = elements.detailsTitle.value.trim();
  if (!title) {
    elements.detailsTitle.focus();
    return;
  }

  const folderExists = state.folders.some((folder) => folder.id === elements.detailsFolder.value);
  task.text = title;
  task.description = elements.detailsDescription.value.trim();
  task.date = normalizeDate(elements.detailsDate.value);
  task.folderId = folderExists ? elements.detailsFolder.value : (state.folders[0]?.id || task.folderId);
  task.updatedAt = new Date().toISOString();

  saveState();
  closeDetails();
  refreshAllViews();
});

elements.detailsDelete.addEventListener("click", () => {
  const task = activeTask();
  if (!task || !confirm(`Ð£Ð´Ð°Ð»Ð¸Ñ‚ÑŒ Ð·Ð°Ð´Ð°Ñ‡Ñƒ Â«${task.text}Â»?`)) return;

  state.tasks = state.tasks.filter((item) => item.id !== task.id);
  saveState();
  closeDetails();
  refreshAllViews();
});

function addSubtask() {
  const task = activeTask();
  if (!task) return;

  const text = elements.subtaskInput.value.trim();
  if (!text) return;

  task.subtasks.push({ id: makeId("sub"), text, done: false });
  task.updatedAt = new Date().toISOString();
  saveState();
  elements.subtaskInput.value = "";
  renderSubtasks(task);
  renderTasks();
}

elements.subtaskInput.addEventListener("keydown", (event) => {
  if (event.key === "Enter") {
    event.preventDefault();
    addSubtask();
  }
});

elements.subtaskList.addEventListener("click", (event) => {
  const button = event.target.closest('[data-action="delete-subtask"]');
  if (!button) return;

  const task = activeTask();
  if (!task) return;
  task.subtasks = task.subtasks.filter((subtask) => subtask.id !== button.dataset.subtaskId);
  task.updatedAt = new Date().toISOString();
  saveState();
  renderSubtasks(task);
  renderTasks();
});

elements.subtaskList.addEventListener("change", (event) => {
  const checkbox = event.target.closest('input[type="checkbox"]');
  if (!checkbox) return;

  const task = activeTask();
  if (!task) return;
  const subtask = task.subtasks.find(
    (item) => item.id === checkbox.closest(".subtask")?.dataset.subtaskId
  );
  if (!subtask) return;

  subtask.done = checkbox.checked;
  task.updatedAt = new Date().toISOString();
  saveState();
  renderSubtasks(task);
  renderTasks();
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && activeTaskId) closeDetails();
});

if (elements.cosmos && elements.fullscreenButton) {
  const currentFullscreen = () => document.fullscreenElement || document.webkitFullscreenElement;
  const button = elements.fullscreenButton;

  function toggleFullscreen() {
    if (currentFullscreen()) {
      const exit = document.exitFullscreen || document.webkitExitFullscreen;
      if (exit) {
        const result = exit.call(document);
        if (result && result.catch) result.catch(() => {});
      }
      return;
    }

    const enter = elements.cosmos.requestFullscreen || elements.cosmos.webkitRequestFullscreen;
    if (enter) {
      const result = enter.call(elements.cosmos);
      if (result && result.catch) result.catch(() => {});
    }
  }

  function syncFullscreenButton() {
    const active = Boolean(currentFullscreen());
    const label = active ? "Ð’Ñ‹Ð¹Ñ‚Ð¸ Ð¸Ð· Ð¿Ð¾Ð»Ð½Ð¾Ð³Ð¾ ÑÐºÑ€Ð°Ð½Ð°" : "ÐÐ° Ð²ÐµÑÑŒ ÑÐºÑ€Ð°Ð½";
    button.dataset.fullscreen = String(active);
    button.setAttribute("aria-label", label);
    button.title = label;
    window.dispatchEvent(new Event("resize"));
  }

  button.addEventListener("click", toggleFullscreen);
  document.addEventListener("fullscreenchange", syncFullscreenButton);
  document.addEventListener("webkitfullscreenchange", syncFullscreenButton);
}

if (elements.notesToggle) {
  const button = elements.notesToggle;

  function syncNotesButton(visible) {
    const hidden = !visible;
    const label = hidden ? "ÐŸÐ¾ÐºÐ°Ð·Ð°Ñ‚ÑŒ Ñ‚ÐµÐºÑÑ‚" : "Ð¡ÐºÑ€Ñ‹Ñ‚ÑŒ Ñ‚ÐµÐºÑÑ‚";
    button.dataset.notesHidden = String(hidden);
    button.setAttribute("aria-label", label);
    button.setAttribute("aria-pressed", String(hidden));
    button.title = label;
  }

  syncNotesButton(true);
  button.addEventListener("click", () => {
    if (!window.toggleBlackHoleNotes) return;
    syncNotesButton(window.toggleBlackHoleNotes());
  });
}

refreshAllViews();
syncRemoteTasks();
setInterval(syncRemoteTasks, 15000);
window.addEventListener("focus", syncRemoteTasks);


