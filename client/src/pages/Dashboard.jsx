import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/client';

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/dashboard')
      .then((res) => setData(res.data))
      .catch((err) =>
        setError(err.response?.data?.error || 'Failed to load dashboard')
      );
  }, []);

  if (error) return <div className="error">{error}</div>;
  if (!data) return <div className="loading">Loading…</div>;

  return (
    <div>
      <h1>Dashboard</h1>

      <section>
        <h2>Your stats</h2>
        <div className="stats-grid">
          <StatCard label="Projects" value={data.projectCount} />
          <StatCard label="My tasks" value={data.myCounts.total} />
          <StatCard label="In progress" value={data.myCounts.in_progress} />
          <StatCard
            label="Overdue"
            value={data.myCounts.overdue}
            variant={data.myCounts.overdue > 0 ? 'danger' : null}
          />
        </div>
      </section>

      <section>
        <h2>All projects (team-wide)</h2>
        <div className="stats-grid">
          <StatCard label="Total tasks" value={data.counts.total} />
          <StatCard label="To do" value={data.counts.todo} />
          <StatCard label="In progress" value={data.counts.in_progress} />
          <StatCard label="Done" value={data.counts.done} />
        </div>
      </section>

      <section>
        <h2>My tasks</h2>
        {data.myTasks.length === 0 ? (
          <p className="empty">No tasks assigned to you yet.</p>
        ) : (
          <div className="task-list">
            {data.myTasks.map((task) => {
              const overdue =
                task.dueDate &&
                new Date(task.dueDate) < new Date() &&
                task.status !== 'done';
              return (
                <Link
                  key={task._id}
                  to={`/projects/${task.project._id}`}
                  className={`task-row ${overdue ? 'task-overdue' : ''}`}
                >
                  <div className="task-main">
                    <div className="task-title">{task.title}</div>
                    <div className="task-meta">{task.project.name}</div>
                  </div>
                  <div className="task-controls">
                    <span className={`status-pill status-${task.status}`}>
                      {task.status.replace('_', ' ')}
                    </span>
                    {task.dueDate && (
                      <span className={overdue ? 'overdue' : 'muted small'}>
                        {new Date(task.dueDate).toLocaleDateString()}
                      </span>
                    )}
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

function StatCard({ label, value, variant }) {
  return (
    <div className={`stat-card ${variant ? 'stat-' + variant : ''}`}>
      <div className="stat-value">{value}</div>
      <div className="stat-label">{label}</div>
    </div>
  );
}
