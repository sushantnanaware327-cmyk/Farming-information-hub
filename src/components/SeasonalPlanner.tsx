import React, { useState } from 'react';
import { TaskRecord } from '../types';
import { CROPS_DATA } from '../data';
import GrowthAlertSchedule from './GrowthAlertSchedule';
import HarvestCountdownManager from './HarvestCountdownManager';
import CropGrowthProgressChart from './CropGrowthProgressChart';
import { 
  Calendar, 
  CheckCircle2, 
  Circle, 
  Plus, 
  Trash2, 
  Sprout, 
  Droplets, 
  Flame, 
  Clock,
  Sparkles,
  Check,
  Timer,
  BarChart3
} from 'lucide-react';

interface SeasonalPlannerProps {
  onOpenAiBot?: (prompt?: string) => void;
}

export default function SeasonalPlanner({ onOpenAiBot }: SeasonalPlannerProps) {
  const [tasks, setTasks] = useState<TaskRecord[]>(() => {
    try {
      const saved = localStorage.getItem('seasonal_farming_tasks');
      return saved ? JSON.parse(saved) : [
        {
          id: 'task-1',
          title: 'Foliar spray Boron & Calcium for tomato fruit cluster setting',
          date: '2026-08-25',
          cropId: 'tomato',
          cropName: 'Tomato',
          category: 'Fertilization',
          completed: false
        },
        {
          id: 'task-2',
          title: 'Scout Cotton field for whitefly and pink bollworm rosettes',
          date: '2026-08-26',
          cropId: 'cotton',
          cropName: 'Cotton',
          category: 'Pest Control',
          completed: true
        },
        {
          id: 'task-3',
          title: 'Deep drip irrigation cycle (4 hours) ahead of forecasted heatwave',
          date: '2026-08-28',
          cropId: 'chilli',
          cropName: 'Chilli',
          category: 'Irrigation',
          completed: false
        }
      ];
    } catch (e) {
      return [
        {
          id: 'task-1',
          title: 'Foliar spray Boron & Calcium for tomato fruit cluster setting',
          date: '2026-08-25',
          cropId: 'tomato',
          cropName: 'Tomato',
          category: 'Fertilization',
          completed: false
        }
      ];
    }
  });

  const [newTitle, setNewTitle] = useState('');
  const [newCropId, setNewCropId] = useState('cotton');
  const [newCategory, setNewCategory] = useState<'Sowing' | 'Irrigation' | 'Fertilization' | 'Pest Control' | 'Harvesting'>('Fertilization');
  const [newDate, setNewDate] = useState(new Date().toISOString().split('T')[0]);
  const [taskAddedToast, setTaskAddedToast] = useState<string | null>(null);

  const handleToggleComplete = (id: string) => {
    const updated = tasks.map(t => t.id === id ? { ...t, completed: !t.completed } : t);
    setTasks(updated);
    try {
      localStorage.setItem('seasonal_farming_tasks', JSON.stringify(updated));
    } catch (e) {
      // ignore
    }
  };

  const handleDeleteTask = (id: string) => {
    const updated = tasks.filter(t => t.id !== id);
    setTasks(updated);
    try {
      localStorage.setItem('seasonal_farming_tasks', JSON.stringify(updated));
    } catch (e) {
      // ignore
    }
  };

  const handleAddDirectTask = (task: TaskRecord) => {
    // Avoid duplicate title on same date
    const exists = tasks.some(t => t.title === task.title && t.date === task.date);
    if (exists) return;

    const updated = [task, ...tasks];
    setTasks(updated);
    try {
      localStorage.setItem('seasonal_farming_tasks', JSON.stringify(updated));
    } catch (e) {
      // ignore
    }
    setTaskAddedToast(`Added: ${task.title.slice(0, 45)}...`);
    setTimeout(() => setTaskAddedToast(null), 3000);
  };

  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;

    const cropObj = CROPS_DATA.find(c => c.id === newCropId);
    const newTask: TaskRecord = {
      id: `task-${Date.now()}`,
      title: newTitle,
      date: newDate,
      cropId: newCropId,
      cropName: cropObj ? cropObj.name : 'General',
      category: newCategory,
      completed: false
    };

    const updated = [newTask, ...tasks];
    setTasks(updated);
    try {
      localStorage.setItem('seasonal_farming_tasks', JSON.stringify(updated));
    } catch (e) {
      // ignore
    }
    setNewTitle('');
  };

  const [plannerSection, setPlannerSection] = useState<'all' | 'chart' | 'harvest' | 'alerts' | 'tasks'>('all');

  return (
    <div className="space-y-6">
      {/* Intro Header & Section Quick Navigation */}
      <div className="bg-white p-5 rounded-3xl border border-stone-200/80 shadow-xs flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-xl font-bold font-display text-stone-950 flex items-center gap-2">
            <Calendar className="w-5 h-5 text-amber-600" />
            Seasonal Planner & Crop Harvest Hub
          </h2>
          <p className="text-xs text-stone-600 mt-1">
            Track live days-to-harvest countdown timers, growth progress analytics, 7-day stage care alerts, and farm tasks.
          </p>
        </div>

        {/* Section Quick Switcher */}
        <div className="flex flex-wrap items-center gap-1.5 bg-stone-100/80 p-1.5 rounded-2xl text-xs font-semibold self-stretch md:self-auto">
          <button
            onClick={() => setPlannerSection('all')}
            className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer ${
              plannerSection === 'all'
                ? 'bg-white text-stone-900 shadow-xs font-bold'
                : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            All Views
          </button>
          <button
            onClick={() => setPlannerSection('chart')}
            className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer flex items-center gap-1.5 ${
              plannerSection === 'chart'
                ? 'bg-emerald-900 text-white shadow-xs font-bold'
                : 'text-stone-600 hover:text-emerald-950'
            }`}
          >
            <BarChart3 className="w-3.5 h-3.5 text-emerald-400" />
            <span>Growth Progress Chart</span>
          </button>
          <button
            onClick={() => setPlannerSection('harvest')}
            className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer flex items-center gap-1.5 ${
              plannerSection === 'harvest'
                ? 'bg-emerald-800 text-white shadow-xs font-bold'
                : 'text-stone-600 hover:text-emerald-900'
            }`}
          >
            <Timer className="w-3.5 h-3.5 text-amber-400" />
            <span>Harvest Countdowns</span>
          </button>
          <button
            onClick={() => setPlannerSection('alerts')}
            className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer ${
              plannerSection === 'alerts'
                ? 'bg-amber-700 text-white shadow-xs font-bold'
                : 'text-stone-600 hover:text-amber-900'
            }`}
          >
            7-Day Alerts
          </button>
          <button
            onClick={() => setPlannerSection('tasks')}
            className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer ${
              plannerSection === 'tasks'
                ? 'bg-stone-900 text-white shadow-xs font-bold'
                : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            Task Log ({tasks.length})
          </button>
        </div>

        {taskAddedToast && (
          <div className="bg-emerald-800 text-white text-xs font-bold px-3 py-1.5 rounded-xl shadow-xs flex items-center gap-1.5 animate-bounce">
            <Check className="w-3.5 h-3.5 text-emerald-200" />
            <span>{taskAddedToast}</span>
          </div>
        )}
      </div>

      {/* 1. Growth Progress Visualization Component (Recharts) */}
      {(plannerSection === 'all' || plannerSection === 'chart') && (
        <CropGrowthProgressChart
          onAddTask={handleAddDirectTask}
          onOpenAiBot={onOpenAiBot}
        />
      )}

      {/* 2. Days-to-Harvest Countdown Tracker Engine */}
      {(plannerSection === 'all' || plannerSection === 'harvest') && (
        <HarvestCountdownManager
          onAddTask={handleAddDirectTask}
          onOpenAiBot={onOpenAiBot}
        />
      )}

      {/* 2. 7-Day Growth Cycle Alert Schedule Engine */}
      {(plannerSection === 'all' || plannerSection === 'alerts') && (
        <GrowthAlertSchedule onAddTask={handleAddDirectTask} />
      )}

      {/* 3. Task Creation & Active Farm Milestones Board */}
      {(plannerSection === 'all' || plannerSection === 'tasks') && (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* Form Panel: Add Custom Farm Task (4 cols) */}
        <div className="lg:col-span-4 bg-white p-6 rounded-3xl border border-stone-200/80 shadow-xs space-y-4">
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-stone-900 border-b border-stone-100 pb-2">
            Custom Farm Operation Log
          </h3>

          <form onSubmit={handleAddTask} className="space-y-3.5 text-xs">
            <div>
              <label className="font-bold text-stone-700">Task Description</label>
              <textarea
                rows={2}
                placeholder="e.g., Spray neem oil 5ml/L for thrips..."
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                className="w-full bg-stone-50 border border-stone-200 rounded-xl p-2.5 mt-1 font-medium text-stone-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div>
              <label className="font-bold text-stone-700">Crop Focus</label>
              <select
                value={newCropId}
                onChange={(e) => setNewCropId(e.target.value)}
                className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 mt-1 font-semibold text-stone-900"
              >
                {CROPS_DATA.map(c => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="font-bold text-stone-700">Category</label>
                <select
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value as any)}
                  className="w-full bg-stone-50 border border-stone-200 rounded-xl px-2.5 py-2 mt-1 font-semibold text-stone-900"
                >
                  <option value="Sowing">Sowing</option>
                  <option value="Irrigation">Irrigation</option>
                  <option value="Fertilization">Fertilization</option>
                  <option value="Pest Control">Pest Control</option>
                  <option value="Harvesting">Harvesting</option>
                </select>
              </div>

              <div>
                <label className="font-bold text-stone-700">Scheduled Date</label>
                <input
                  type="date"
                  value={newDate}
                  onChange={(e) => setNewDate(e.target.value)}
                  className="w-full bg-stone-50 border border-stone-200 rounded-xl px-2.5 py-2 mt-1 font-semibold text-stone-900"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={!newTitle.trim()}
              className="w-full bg-emerald-800 hover:bg-emerald-900 disabled:opacity-50 text-white font-bold py-2.5 rounded-xl transition-colors cursor-pointer shadow-xs flex items-center justify-center gap-1.5 active:scale-95"
            >
              <Plus className="w-4 h-4" />
              <span>Add Farm Task</span>
            </button>
          </form>
        </div>

        {/* Task List (8 cols) */}
        <div className="lg:col-span-8 space-y-3">
          <div className="flex items-center justify-between text-xs font-extrabold uppercase text-stone-700 tracking-wider px-1">
            <span>Active Farm Task Milestones ({tasks.length})</span>
            <span className="text-[11px] font-normal text-stone-500 lowercase">
              {tasks.filter(t => t.completed).length} completed
            </span>
          </div>

          <div className="space-y-2.5">
            {tasks.length === 0 ? (
              <div className="bg-white p-8 rounded-3xl border border-stone-200 text-center text-stone-500 text-xs font-semibold">
                No active farm tasks. Add from the 7-Day Alert Schedule above or create a custom task.
              </div>
            ) : (
              tasks.map((task) => (
                <div
                  key={task.id}
                  className={`p-4 rounded-2xl border transition-all flex items-start justify-between gap-3 bg-white ${
                    task.completed ? 'border-emerald-200 bg-emerald-50/20' : 'border-stone-200/80 shadow-xs'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <button
                      onClick={() => handleToggleComplete(task.id)}
                      className="mt-0.5 text-stone-400 hover:text-emerald-700 cursor-pointer"
                    >
                      {task.completed ? (
                        <CheckCircle2 className="w-5 h-5 text-emerald-600 fill-emerald-100" />
                      ) : (
                        <Circle className="w-5 h-5 text-stone-300" />
                      )}
                    </button>

                    <div>
                      <h4 className={`text-xs font-bold ${task.completed ? 'line-through text-stone-400' : 'text-stone-950'}`}>
                        {task.title}
                      </h4>

                      {task.notes && (
                        <p className="text-[11px] text-stone-600 mt-1 bg-stone-50 px-2 py-0.5 rounded border border-stone-200/50">
                          {task.notes}
                        </p>
                      )}

                      <div className="flex flex-wrap items-center gap-2 mt-1.5 text-[10px] font-semibold text-stone-500">
                        <span className="bg-stone-100 px-2 py-0.5 rounded text-stone-700">{task.cropName}</span>
                        <span className="bg-amber-50 text-amber-800 px-2 py-0.5 rounded border border-amber-200">{task.category}</span>
                        <span className="font-mono text-stone-400">Due: {task.date}</span>
                      </div>
                    </div>
                  </div>

                  <button
                    onClick={() => handleDeleteTask(task.id)}
                    className="p-1.5 text-stone-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition-colors cursor-pointer"
                    title="Delete task"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

      </div>
      )}
    </div>
  );
}
