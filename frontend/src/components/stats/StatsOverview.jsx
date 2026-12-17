import { AlertTriangle, CheckCircle2, Clock, ListTodo } from 'lucide-react';

export function StatsOverview({ stats }) {
  const cards = [
    {
      label: 'Total Tasks',
      value: stats.total,
      hint: `${stats.todo} to do`,
      icon: ListTodo,
      tone: 'text-slate-700 bg-slate-100',
    },
    {
      label: 'In Progress',
      value: stats.inProgress,
      hint: `${stats.dueToday} due today`,
      icon: Clock,
      tone: 'text-indigo-700 bg-indigo-50',
    },
    {
      label: 'Completed',
      value: stats.completed,
      hint: `${stats.completionRate}% completion rate`,
      icon: CheckCircle2,
      tone: 'text-emerald-700 bg-emerald-50',
    },
    {
      label: 'Overdue',
      value: stats.overdue,
      hint: stats.overdue > 0 ? 'Needs attention' : 'All caught up',
      icon: AlertTriangle,
      tone: stats.overdue > 0 ? 'text-rose-700 bg-rose-50' : 'text-slate-500 bg-slate-100',
    },
  ];

  return (
    <section aria-label="Task statistics" className="space-y-4">
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs transition hover:border-slate-300"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-500">{card.label}</span>
                <div className={`rounded-xl p-2 ${card.tone}`}>
                  <Icon className="h-4 w-4" />
                </div>
              </div>
              <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
                {card.value}
              </p>
              <p className="mt-0.5 text-xs text-slate-500">{card.hint}</p>
            </div>
          );
        })}
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
          <span className="font-semibold text-slate-800">Overall Progress</span>
          <div className="flex items-center gap-3 text-xs text-slate-500">
            <span>Urgent: {stats.byPriority?.urgent || 0}</span>
            <span>High: {stats.byPriority?.high || 0}</span>
            <span className="font-semibold text-indigo-600">{stats.completionRate}% done</span>
          </div>
        </div>
        <div className="mt-2.5 h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
          <div
            className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-emerald-500 transition-all duration-500"
            style={{ width: `${stats.completionRate}%` }}
          />
        </div>
      </div>
    </section>
  );
}
