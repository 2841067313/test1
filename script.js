const taskForm = document.getElementById('task-form');
const taskInput = document.getElementById('new-task');
const taskList = document.getElementById('task-list');
const taskCount = document.getElementById('task-count');
const completedCount = document.getElementById('completed-count');
const filterButtons = document.querySelectorAll('[data-filter]');
const formError = document.getElementById('task-form-error');
const darkModeToggle = document.getElementById('dark-mode-toggle');
const darkModeKey = 'taskManagerDarkMode';

const state = {
    tasks: [],
    filter: 'all'
};

function getFilteredTasks() {
    if (state.filter === 'completed') {
        return state.tasks.filter((task) => task.completed);
    }
    if (state.filter === 'pending') {
        return state.tasks.filter((task) => !task.completed);
    }
    return state.tasks;
}

function renderTasks() {
    taskList.innerHTML = '';
    const filteredTasks = getFilteredTasks();

    if (filteredTasks.length === 0) {
        const emptyMessage = document.createElement('li');
        emptyMessage.className = 'task-list__empty';
        emptyMessage.textContent = state.tasks.length === 0 ? '暂无任务，请先添加。' : '当前筛选条件下没有任务。';
        taskList.appendChild(emptyMessage);
    } else {
        filteredTasks.forEach((task) => {
            const item = document.createElement('li');
            item.className = 'task-item';

            const checkbox = document.createElement('input');
            checkbox.type = 'checkbox';
            checkbox.checked = task.completed;
            checkbox.className = 'task-item__checkbox';
            checkbox.id = `task-${task.id}`;
            checkbox.setAttribute('aria-label', task.completed ? `取消标记 ${task.text} 为完成` : `标记 ${task.text} 为完成`);
            checkbox.addEventListener('change', () => toggleTask(task.id));

            const label = document.createElement('label');
            label.htmlFor = checkbox.id;
            label.className = `task-item__text ${task.completed ? 'task-item__text--completed' : ''}`;
            label.textContent = task.text;

            const deleteButton = document.createElement('button');
            deleteButton.type = 'button';
            deleteButton.className = 'task-item__button';
            deleteButton.textContent = '删除';
            deleteButton.addEventListener('click', () => removeTask(task.id));

            item.append(checkbox, label, deleteButton);
            taskList.appendChild(item);
        });
    }

    updateSummary();
}

function updateSummary() {
    const total = state.tasks.length;
    const completed = state.tasks.filter((task) => task.completed).length;
    taskCount.textContent = total;
    completedCount.textContent = completed;
}

function addTask(text) {
    const trimmed = text.trim();
    if (!trimmed) {
        formError.textContent = '请输入任务内容，不能添加空任务。';
        taskInput.classList.add('task-form__input--invalid');
        taskInput.focus();
        return;
    }

    state.tasks.push({
        id: Date.now().toString(),
        text: trimmed,
        completed: false
    });

    taskInput.value = '';
    formError.textContent = '';
    taskInput.classList.remove('task-form__input--invalid');
    renderTasks();
    taskInput.focus();
}

function toggleTask(id) {
    state.tasks = state.tasks.map((task) =>
        task.id === id ? { ...task, completed: !task.completed } : task
    );
    renderTasks();
}

function removeTask(id) {
    state.tasks = state.tasks.filter((task) => task.id !== id);
    renderTasks();
}

function setFilter(filter) {
    state.filter = filter;
    updateFilterButtons();
    renderTasks();
}

function updateFilterButtons() {
    filterButtons.forEach((button) => {
        const isActive = button.dataset.filter === state.filter;
        button.classList.toggle('task-filter__button--active', isActive);
        button.setAttribute('aria-pressed', isActive.toString());
        button.setAttribute('aria-label', isActive ? `当前筛选条件：${button.textContent}` : `切换到筛选条件：${button.textContent}`);  
        button.disabled = isActive;
        button.setAttribute('tabindex', isActive ? '-1' : '0');
    });
}

function applyDarkMode(isDark) {
    document.body.classList.toggle('dark', isDark);
    if (darkModeToggle) {
        darkModeToggle.textContent = isDark ? '亮色模式' : '深色模式';
        darkModeToggle.setAttribute('aria-pressed', String(isDark));
    }
}

function loadDarkModePreference() {
    if (!darkModeToggle) return;
    const storedPreference = localStorage.getItem(darkModeKey);
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    const useDarkMode = storedPreference ? storedPreference === 'true' : prefersDark;
    applyDarkMode(useDarkMode);
}

filterButtons.forEach((button) => {
    button.addEventListener('click', () => setFilter(button.dataset.filter));
});

if (darkModeToggle) {
    darkModeToggle.addEventListener('click', () => {
        const nextMode = !document.body.classList.contains('dark');
        localStorage.setItem(darkModeKey, String(nextMode));
        applyDarkMode(nextMode);
    });
}

taskInput.addEventListener('input', () => {
    if (taskInput.value.trim()) {
        formError.textContent = '';
        taskInput.classList.remove('task-form__input--invalid');
    }
});

taskForm.addEventListener('submit', (event) => {
    event.preventDefault();
    addTask(taskInput.value);
});

loadDarkModePreference();
updateFilterButtons();
renderTasks();
