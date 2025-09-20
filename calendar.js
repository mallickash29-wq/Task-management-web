import { db } from "./firebaseConfig.js";
import { ref, push, onValue, update, remove } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-database.js";

let currentView = 'month';
let tasks = {};

// DOM Elements
const calendar = document.getElementById('calendar');
// Inline delete button handler (only act if delete button clicked)
calendar.addEventListener('click', (e) => {
  const btn = e.target.closest('.deleteInlineBtn');
  if(btn) {
    e.preventDefault();
    e.stopPropagation(); 
    const id = btn.dataset.id;
    if(id && confirm('Delete this task?')){
      remove(ref(db, `tasks/${id}`)).catch(err => console.error('Delete failed', err));
    }
  }
});


const monthViewBtn = document.getElementById('monthViewBtn');
const weekViewBtn = document.getElementById('weekViewBtn');
const addTaskBtn = document.getElementById('addTaskBtn');
const addTaskModal = document.getElementById('addTaskModal');
const saveTaskBtn = document.getElementById('saveTaskBtn');
const closeModalBtn = document.getElementById('closeModalBtn');
// Sidebar Elements
const sidebar = document.getElementById('sidebar');
const sidebarTasks = document.getElementById('sidebarTasks');
const selectedDateSpan = document.getElementById('selectedDate');

let selectedDate = new Date().toISOString().split('T')[0]; 
monthViewBtn.addEventListener('click', () => { currentView = 'month'; renderCalendar(); });
weekViewBtn.addEventListener('click', () => { currentView = 'week'; renderCalendar(); });

// Modal Open/Close
addTaskBtn.addEventListener('click', () => {
  
  if(!selectedDate) {
    selectedDate = new Date().toISOString().split('T')[0];
  }

  
  document.getElementById('taskTitle').value = '';
  document.getElementById('taskDescription').value = '';
  document.getElementById('taskTime').value = '';
  document.getElementById('taskPriority').value = '';


  saveTaskBtn.onclick = handleSaveNewTask;
  addTaskModal.style.display = 'block';
    animateModal("#addTaskModal");

});

closeModalBtn.addEventListener('click', () => addTaskModal.style.display = 'none');


function handleSaveNewTask() {
  const title = document.getElementById('taskTitle').value;
  const description = document.getElementById('taskDescription').value;
  const time = document.getElementById('taskTime').value;
  const priority = document.getElementById('taskPriority').value;

  if(!title) return alert("Title is required");

  const newTask = { title, description, time, priority, date: selectedDate };
  push(ref(db, 'tasks/'), newTask);

  addTaskModal.style.display = 'none';
  renderCalendar();
}

// Set default save handler
saveTaskBtn.onclick = handleSaveNewTask;


// Fetch Tasks
onValue(ref(db, 'tasks/'), snapshot => {
  tasks = snapshot.val() || {};
  renderCalendar();
});

// Render Calendar
function renderCalendar() {
  calendar.innerHTML = '';
    // Day headers row (Sun - Sat)
  const daysOfWeek = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
  daysOfWeek.forEach(d => {
    const header = document.createElement('div');
    header.className = 'day-header';
    header.textContent = d;
    calendar.appendChild(header);
  });

  const today = new Date();

  if(currentView === 'month'){
  const firstDay = new Date(today.getFullYear(), today.getMonth(), 1).getDay();
  const daysInMonth = new Date(today.getFullYear(), today.getMonth()+1, 0).getDate();
  const totalCells = 42; 

  for(let i=0; i<totalCells; i++){
    let dayNumber = i - firstDay + 1;
    if(dayNumber > 0 && dayNumber <= daysInMonth){
      const day = new Date(today.getFullYear(), today.getMonth(), dayNumber);
      const dateStr = `${day.getFullYear()}-${String(day.getMonth()+1).padStart(2,'0')}-${String(day.getDate()).padStart(2,'0')}`;
      
      const dayDiv = document.createElement('div');
      dayDiv.className = 'day';
      dayDiv.dataset.date = dateStr;
      dayDiv.innerHTML = `<strong>${dayNumber}</strong><div class="tasks">${renderTasks(dateStr)}</div>`;
            // Highlight today's date
      if(dateStr === new Date().toISOString().split('T')[0]){
        dayDiv.style.background = "#d0f0d0";
        dayDiv.style.fontWeight = "bold";
      }


      
      dayDiv.addEventListener('click', () => {
        selectedDate = dateStr;
        selectedDateSpan.textContent = dateStr;
        renderSidebarTasks();
        
      });

      calendar.appendChild(dayDiv);
    } else {
      calendar.innerHTML += `<div class="day empty"></div>`;
    }
  }
}
  else if(currentView === 'week'){
    const firstDayOfWeek = today.getDate() - today.getDay();
    for(let i=0;i<7;i++){
      const day = new Date(today.getFullYear(), today.getMonth(), firstDayOfWeek + i);
      const dateStr = `${day.getFullYear()}-${String(day.getMonth()+1).padStart(2,'0')}-${String(day.getDate()).padStart(2,'0')}`;
      const dayDiv = document.createElement('div');
dayDiv.className = 'day';
dayDiv.dataset.date = dateStr;
dayDiv.innerHTML = `<strong>${day.getDate()}</strong><div class="tasks">${renderTasks(dateStr)}</div>`;
dayDiv.addEventListener('click', () => {
  selectedDate = dateStr;
  selectedDateSpan.textContent = dateStr;
  renderSidebarTasks();
  addTaskModal.style.display = 'block';
    animateModal("#addTaskModal");

});
calendar.appendChild(dayDiv);
    }
  }

  enableDragDrop();
  renderSidebarTasks(); 
    if (window.animateIn) {
    animateIn('.day',   { y: 10, stagger: 0.01, duration: 0.35 });
    animateIn('.task',  { y:  6, stagger: 0.03, duration: 0.35 });
  }

}

// Render Tasks for a Date
function renderTasks(dateStr){
  return Object.entries(tasks)
    .filter(([id, t]) => t.date === dateStr)
    .map(([id, t]) => `
      <div class="task" draggable="true" data-id="${id}">
        <span class="task-title">${t.title} (${t.priority})</span>
        <button class="deleteInlineBtn" data-id="${id}" title="Delete task" type="button">🗑</button>
      </div>
    `).join('');
}


function renderSidebarTasks(){
  sidebarTasks.innerHTML = '';
  Object.entries(tasks)
    .filter(([id, t]) => t.date === selectedDate)
    .forEach(([id, t]) => {
      const taskDiv = document.createElement('div');
      taskDiv.innerHTML = `
        <strong>${t.title}</strong> (${t.priority})<br>
        ${t.description || ''}<br>
        <button class="editTaskBtn">Edit</button>
        <button class="deleteTaskBtn">Delete</button>
        <button class="completeTaskBtn">${t.completed ? 'Undo' : 'Complete'}</button>
      `;

      // Edit
      taskDiv.querySelector('.editTaskBtn').addEventListener('click', () => {
        document.getElementById('taskTitle').value = t.title;
        document.getElementById('taskDescription').value = t.description;
        document.getElementById('taskTime').value = t.time;
        document.getElementById('taskPriority').value = t.priority;
        addTaskModal.style.display = 'block';
        animateModal("#addTaskModal");


        saveTaskBtn.onclick = () => {
  update(ref(db, `tasks/${id}`), {
    title: document.getElementById('taskTitle').value,
    description: document.getElementById('taskDescription').value,
    time: document.getElementById('taskTime').value,
    priority: document.getElementById('taskPriority').value
  });
  addTaskModal.style.display = 'none';
  renderCalendar();
  
  saveTaskBtn.onclick = handleSaveNewTask;
};

      });

     // Delete
taskDiv.querySelector('.deleteTaskBtn').addEventListener('click', () => {
  if(confirm("Delete this task?")){
    remove(ref(db, `tasks/${id}`));
  }
});

      // Complete
      taskDiv.querySelector('.completeTaskBtn').addEventListener('click', () => {
        update(ref(db, `tasks/${id}`), { completed: !t.completed });
      });

      sidebarTasks.appendChild(taskDiv);
    });
}

// Drag & Drop
function enableDragDrop(){
  const taskElements = document.querySelectorAll('.task');
  const dayElements = document.querySelectorAll('.day');

  taskElements.forEach(task => {
    task.addEventListener('dragstart', e => {
      e.dataTransfer.setData('taskId', task.dataset.id);
    });
  });

  dayElements.forEach(day => {
    day.addEventListener('dragover', e => e.preventDefault());
    day.addEventListener('drop', e => {
      e.preventDefault();
      const taskId = e.dataTransfer.getData('taskId');
      const newDate = day.dataset.date;
      if(taskId && newDate){
        update(ref(db, `tasks/${taskId}`), { date: newDate });
      }
    });
  });
}