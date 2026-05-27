const taskForm = document.getElementById('task-form');
const taskInput = document.getElementById('new-task');
const taskPriority = document.getElementById('task-priority');
const taskDuedate = document.getElementById('task-duedate');
const taskCategory = document.getElementById('task-category');
const taskList = document.getElementById('task-list');
const taskCount = document.getElementById('task-count');
const completedCount = document.getElementById('completed-count');
const filterButtons = document.querySelectorAll('[data-filter]');
const formError = document.getElementById('task-form-error');
const darkModeToggle = document.getElementById('dark-mode-toggle');
const taskSearch = document.getElementById('task-search');
const taskSortSelect = document.getElementById('task-sort-select');
const selectAllCheckbox = document.getElementById('select-all');
const batchDeleteBtn = document.getElementById('batch-delete');
const batchCompleteBtn = document.getElementById('batch-complete');
const highPriorityCount = document.getElementById('high-priority-count');
const overdueCount = document.getElementById('overdue-count');
const progressFill = document.getElementById('progress-fill');
const chartCompleted = document.getElementById('chart-completed');
const chartPending = document.getElementById('chart-pending');

const darkModeKey = 'taskManagerDarkMode';
const tasksStorageKey = 'taskManagerTasks';

const state = {
    tasks: [],
    filter: 'all',
    searchQuery: '',
    sortBy: 'created',
    selectedTaskIds: new Set()
};

function getFilteredAndSearchedTasks() {
    let filtered = state.tasks;

    // Filter by status
    if (state.filter === 'completed') {
        filtered = filtered.filter(task => task.completed);
    } else if (state.filter === 'pending') {
        filtered = filtered.filter(task => !task.completed);
    } else if (state.filter === 'overdue') {
        filtered = filtered.filter(task => isOverdue(task) && !task.completed);
    }

    // Filter by search query
    if (state.searchQuery) {
        const query = state.searchQuery.toLowerCase();
        filtered = filtered.filter(task =>
            task.text.toLowerCase().includes(query) ||
            (task.category && task.category.toLowerCase().includes(query))
        );
    }

    // Sort tasks
    filtered.sort((a, b) => {
        if (state.sortBy === 'priority') {
            const priorityOrder = { high: 0, medium: 1, low: 2 };
            return priorityOrder[a.priority] - priorityOrder[b.priority];
        } else if (state.sortBy === 'duedate') {
            if (!a.dueDate && !b.dueDate) return b.createdAt - a.createdAt;
            if (!a.dueDate) return 1;
            if (!b.dueDate) return -1;
            return new Date(a.dueDate) - new Date(b.dueDate);
        } else {
            return b.createdAt - a.createdAt;
        }
    });

    return filtered;
}

function isOverdue(task) {
    if (!task.dueDate || task.completed) return false;
    return new Date(task.dueDate) < new Date().setHours(0, 0, 0, 0);
}

function formatDate(dateStr) {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (date < today) return '已逾期';
    if (date.toDateString() === today.toDateString()) return '今天';
    if (date.getTime() - today.getTime() === 86400000) return '明天';

    return date.toLocaleDateString('zh-CN', { month: 'short', day: 'numeric' });
}

function renderTasks() {
    taskList.innerHTML = '';
    const filteredTasks = getFilteredAndSearchedTasks();

    if (filteredTasks.length === 0) {
        const emptyMessage = document.createElement('li');
        emptyMessage.className = 'task-list__empty';
        emptyMessage.textContent = state.tasks.length === 0 ? '暂无任务，请先添加。' : '当前条件下没有任务。';
        taskList.appendChild(emptyMessage);
        selectAllCheckbox.checked = false;
    } else {
        filteredTasks.forEach(task => {
            const item = document.createElement('li');
            item.className = 'task-item';

            const selectCheckbox = document.createElement('input');
            selectCheckbox.type = 'checkbox';
            selectCheckbox.className = 'task-item__batch-select';
            selectCheckbox.checked = state.selectedTaskIds.has(task.id);
            selectCheckbox.addEventListener('change', () => toggleTaskSelection(task.id));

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

            const meta = document.createElement('div');
            meta.className = 'task-item__meta';

            const priority = document.createElement('span');
            priority.className = `task-item__priority priority-${task.priority}`;
            priority.textContent = { high: '高', medium: '中', low: '低' }[task.priority];
            meta.appendChild(priority);

            if (task.dueDate) {
                const dueDateEl = document.createElement('span');
                dueDateEl.className = `task-item__duedate ${isOverdue(task) ? 'task-item__duedate--overdue' : ''}`;
                dueDateEl.textContent = formatDate(task.dueDate);
                meta.appendChild(dueDateEl);
            }

            if (task.category) {
                const categoryEl = document.createElement('span');
                categoryEl.className = 'task-item__category';
                categoryEl.textContent = task.category;
                meta.appendChild(categoryEl);
            }

            const editButton = document.createElement('button');
            editButton.type = 'button';
            editButton.className = 'task-item__edit';
            editButton.textContent = '编辑';
            editButton.addEventListener('click', () => editTask(task.id));

            const deleteButton = document.createElement('button');
            deleteButton.type = 'button';
            deleteButton.className = 'task-item__button';
            deleteButton.textContent = '删除';
            deleteButton.addEventListener('click', () => removeTask(task.id));

            item.append(selectCheckbox, checkbox, label, meta, editButton, deleteButton);
            taskList.appendChild(item);
        });
    }

    updateSummary();
    updateStats();
}

function updateSummary() {
    const total = state.tasks.length;
    const completed = state.tasks.filter(task => task.completed).length;
    taskCount.textContent = total;
    completedCount.textContent = completed;
}

function updateStats() {
    const high = state.tasks.filter(task => task.priority === 'high' && !task.completed).length;
    const overdue = state.tasks.filter(task => isOverdue(task) && !task.completed).length;
    highPriorityCount.textContent = high;
    overdueCount.textContent = overdue;

    const total = state.tasks.length;
    const completed = state.tasks.filter(task => task.completed).length;
    chartCompleted.textContent = completed;
    chartPending.textContent = total - completed;

    if (total > 0) {
        const percent = (completed / total) * 100;
        progressFill.style.width = percent + '%';
    } else {
        progressFill.style.width = '0%';
    }
}

function addTask(text, priority, dueDate, category) {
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
        completed: false,
        priority: priority || 'medium',
        dueDate: dueDate || '',
        category: category || '',
        createdAt: Date.now()
    });

    saveTasks();
    taskInput.value = '';
    taskPriority.value = 'medium';
    taskDuedate.value = '';
    taskCategory.value = '';
    formError.textContent = '';
    taskInput.classList.remove('task-form__input--invalid');
    renderTasks();
    taskInput.focus();
}

function toggleTask(id) {
    state.tasks = state.tasks.map(task =>
        task.id === id ? { ...task, completed: !task.completed } : task
    );
    saveTasks();
    renderTasks();
}

function removeTask(id) {
    state.tasks = state.tasks.filter(task => task.id !== id);
    state.selectedTaskIds.delete(id);
    saveTasks();
    renderTasks();
}

function editTask(id) {
    const task = state.tasks.find(t => t.id === id);
    if (!task) return;

    const newText = prompt('编辑任务:', task.text);
    if (newText === null) return;

    const trimmed = newText.trim();
    if (!trimmed) {
        alert('任务内容不能为空');
        return;
    }

    task.text = trimmed;
    saveTasks();
    renderTasks();
}

function setFilter(filter) {
    state.filter = filter;
    updateFilterButtons();
    renderTasks();
}

function updateFilterButtons() {
    filterButtons.forEach(button => {
        const isActive = button.dataset.filter === state.filter;
        button.classList.toggle('task-filter__button--active', isActive);
        button.setAttribute('aria-pressed', isActive.toString());
        button.setAttribute('aria-label', isActive ? `当前筛选条件：${button.textContent}` : `切换到筛选条件：${button.textContent}`);
        button.disabled = isActive;
        button.setAttribute('tabindex', isActive ? '-1' : '0');
    });
}

function toggleTaskSelection(id) {
    if (state.selectedTaskIds.has(id)) {
        state.selectedTaskIds.delete(id);
    } else {
        state.selectedTaskIds.add(id);
    }
    updateBatchButtons();
    renderTasks();
}

function updateBatchButtons() {
    const hasSelected = state.selectedTaskIds.size > 0;
    batchDeleteBtn.disabled = !hasSelected;
    batchCompleteBtn.disabled = !hasSelected;
}

function applyDarkMode(isDark) {
    document.body.classList.toggle('dark', isDark);
    if (darkModeToggle) {
        darkModeToggle.textContent = isDark ? '亮色模式' : '深色模式';
        darkModeToggle.setAttribute('aria-pressed', String(isDark));
    }
    localStorage.setItem(darkModeKey, String(isDark));
}

function loadDarkModePreference() {
    if (!darkModeToggle) return;
    const storedPreference = localStorage.getItem(darkModeKey);
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    const useDarkMode = storedPreference ? storedPreference === 'true' : prefersDark;
    applyDarkMode(useDarkMode);
}

function saveTasks() {
    localStorage.setItem(tasksStorageKey, JSON.stringify(state.tasks));
}

function loadTasks() {
    const saved = localStorage.getItem(tasksStorageKey);
    if (saved) {
        try {
            state.tasks = JSON.parse(saved);
        } catch (e) {
            state.tasks = [];
        }
    }
}

// Event listeners
filterButtons.forEach(button => {
    button.addEventListener('click', () => setFilter(button.dataset.filter));
});

if (darkModeToggle) {
    darkModeToggle.addEventListener('click', () => {
        const nextMode = !document.body.classList.contains('dark');
        applyDarkMode(nextMode);
    });
}

taskInput.addEventListener('input', () => {
    if (taskInput.value.trim()) {
        formError.textContent = '';
        taskInput.classList.remove('task-form__input--invalid');
    }
});

taskSearch.addEventListener('input', (e) => {
    state.searchQuery = e.target.value;
    renderTasks();
});

taskSortSelect.addEventListener('change', (e) => {
    state.sortBy = e.target.value;
    renderTasks();
});

taskForm.addEventListener('submit', (event) => {
    event.preventDefault();
    addTask(taskInput.value, taskPriority.value, taskDuedate.value, taskCategory.value);
});

selectAllCheckbox.addEventListener('change', (e) => {
    const filtered = getFilteredAndSearchedTasks();
    if (e.target.checked) {
        filtered.forEach(task => state.selectedTaskIds.add(task.id));
    } else {
        filtered.forEach(task => state.selectedTaskIds.delete(task.id));
    }
    updateBatchButtons();
    renderTasks();
});

batchDeleteBtn.addEventListener('click', () => {
    if (confirm('确认删除选中的任务吗？')) {
        state.tasks = state.tasks.filter(task => !state.selectedTaskIds.has(task.id));
        state.selectedTaskIds.clear();
        saveTasks();
        renderTasks();
    }
});

batchCompleteBtn.addEventListener('click', () => {
    state.tasks = state.tasks.map(task =>
        state.selectedTaskIds.has(task.id) ? { ...task, completed: true } : task
    );
    state.selectedTaskIds.clear();
    saveTasks();
    renderTasks();
});

// Keyboard shortcuts
document.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey) {
        if (e.key === 'k' || e.key === 'K') {
            e.preventDefault();
            taskSearch.focus();
            taskSearch.select();
        }
    }
});

// Initialize
loadDarkModePreference();
loadTasks();
updateFilterButtons();
updateBatchButtons();
renderTasks();
