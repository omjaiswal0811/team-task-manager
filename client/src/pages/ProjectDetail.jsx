import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function ProjectDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [project, setProject] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [role, setRole] = useState('member');
  const [error, setError] = useState('');

  const [showNewTask, setShowNewTask] = useState(false);
  const [taskTitle, setTaskTitle] = useState('');
  const [taskDescription, setTaskDescription] = useState('');
  const [taskAssignee, setTaskAssignee] = useState('');
  const [taskDueDate, setTaskDueDate] = useState('');

  const [memberEmail, setMemberEmail] = useState('');
  const [memberRole, setMemberRole] = useState('member');
  const [memberError, setMemberError] = useState('');

  const load = async () => {
    try {
      const [projectRes, tasksRes] = await Promise.all([
        api.get(`/projects/${id}`),
        api.get(`/projects/${id}/tasks`),
      ]);
      setProject(projectRes.data.project);
      setRole(projectRes.data.role);
      setTasks(tasksRes.data.tasks);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load project');
    }
  };

  useEffect(() => {
    load();
  }, [id]);

  const handleCreateTask = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await api.post(`/projects/${id}/tasks`, {
        title: taskTitle,
        description: taskDescription,
        assignee: taskAssignee || null,
        dueDate: taskDueDate || null,
      });
      setTaskTitle('');
      setTaskDescription('');
      setTaskAssignee('');
      setTaskDueDate('');
      setShowNewTask(false);
      await load();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to create task');
    }
  };

  const handleStatusChange = async (taskId, status) => {
    try {
      await api.patch(`/tasks/${taskId}`, { status });
      await load();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to update task');
    }
  };

  const handleDeleteTask = async (taskId) => {
    if (!confirm('Delete this task?')) return;
    try {
      await api.delete(`/tasks/${taskId}`);
      await load();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to delete task');
    }
  };

  const handleAddMember = async (e) => {
    e.preventDefault();
    setMemberError('');
    try {
      await api.post(`/projects/${id}/members`, {
        email: memberEmail,
        role: memberRole,
      });
      setMemberEmail('');
      setMemberRole('member');
      await load();
    } catch (err) {
      setMemberError(err.response?.data?.error || 'Failed to add member');
    }
  };

  const handleRemoveMember = async (userId) => {
    if (!confirm('Remove this member from the project?')) return;
    try {
      await api.delete(`/projects/${id}/members/${userId}`);
      await load();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to remove member');
    }
  };

  const handleDeleteProject = async () => {
    if (!confirm('Delete this project and all its tasks? This cannot be undone.'))
      return;
    try {
      await api.delete(`/projects/${id}`);
      navigate('/projects');
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to delete project');
    }
  };

  if (error && !project) return <div className="error">{error}</div>;
  if (!project) return <div className="loading">Loading…</div>;

  const isAdmin = role === 'admin';

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>{project.name}</h1>
          {project.description && <p className="muted">{project.description}</p>}
        </div>
        {isAdmin && (
          <button onClick={handleDeleteProject} className="btn-danger">
            Delete project
          </button>
        )}
      </div>

      {error && <div className="error">{error}</div>}

      <div className="two-col">
        <div className="main-col">
          <div className="section-header">
            <h2>Tasks</h2>
            <button
              onClick={() => setShowNewTask(!showNewTask)}
              className="btn-primary"
            >
              {showNewTask ? 'Cancel' : 'New task'}
            </button>
          </div>

          {showNewTask && (
            <form onSubmit={handleCreateTask} className="card">
              <label>
                Title
                <input
                  value={taskTitle}
                  onChange={(e) => setTaskTitle(e.target.value)}
                  required
                  autoFocus
                />
              </label>
              <label>
                Description
                <textarea
                  value={taskDescription}
                  onChange={(e) => setTaskDescription(e.target.value)}
                />
              </label>
              <div className="form-row">
                <label>
                  Assign to
                  <select
                    value={taskAssignee}
                    onChange={(e) => setTaskAssignee(e.target.value)}
                  >
                    <option value="">Unassigned</option>
                    {project.members.map((m) => (
                      <option key={m.user._id} value={m.user._id}>
                        {m.user.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Due date
                  <input
                    type="date"
                    value={taskDueDate}
                    onChange={(e) => setTaskDueDate(e.target.value)}
                  />
                </label>
              </div>
              <button type="submit" className="btn-primary">
                Create task
              </button>
            </form>
          )}

          {tasks.length === 0 ? (
            <p className="empty">No tasks yet.</p>
          ) : (
            <div className="task-list">
              {tasks.map((task) => (
                <TaskRow
                  key={task._id}
                  task={task}
                  currentUser={user}
                  role={role}
                  onStatusChange={handleStatusChange}
                  onDelete={handleDeleteTask}
                />
              ))}
            </div>
          )}
        </div>

        <aside className="side-col">
          <h3>Members ({project.members.length})</h3>
          <ul className="member-list">
            {project.members.map((m) => (
              <li key={m.user._id}>
                <div>
                  <div>{m.user.name}</div>
                  <div className="muted small">{m.user.email}</div>
                </div>
                <div className="member-actions">
                  <span className={`role-pill role-${m.role}`}>{m.role}</span>
                  {isAdmin && m.user._id !== project.createdBy._id && (
                    <button
                      onClick={() => handleRemoveMember(m.user._id)}
                      className="btn-link-danger"
                      title="Remove member"
                    >
                      ×
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>

          {isAdmin && (
            <form onSubmit={handleAddMember} className="add-member">
              <h4>Add member</h4>
              {memberError && <div className="error">{memberError}</div>}
              <input
                type="email"
                placeholder="user@example.com"
                value={memberEmail}
                onChange={(e) => setMemberEmail(e.target.value)}
                required
              />
              <select
                value={memberRole}
                onChange={(e) => setMemberRole(e.target.value)}
              >
                <option value="member">Member</option>
                <option value="admin">Admin</option>
              </select>
              <button type="submit" className="btn-primary">
                Add
              </button>
            </form>
          )}
        </aside>
      </div>
    </div>
  );
}

function TaskRow({ task, currentUser, role, onStatusChange, onDelete }) {
  const isAssignee = task.assignee?._id === currentUser._id;
  const canEdit = role === 'admin' || isAssignee;
  const canDelete = role === 'admin';
  const overdue =
    task.dueDate &&
    new Date(task.dueDate) < new Date() &&
    task.status !== 'done';

  return (
    <div className={`task-row ${overdue ? 'task-overdue' : ''}`}>
      <div className="task-main">
        <div className="task-title">{task.title}</div>
        {task.description && (
          <div className="task-meta">{task.description}</div>
        )}
        <div className="task-meta">
          {task.assignee ? `Assigned to ${task.assignee.name}` : 'Unassigned'}
          {task.dueDate && (
            <span className={overdue ? 'overdue' : ''}>
              {' · Due '}
              {new Date(task.dueDate).toLocaleDateString()}
            </span>
          )}
        </div>
      </div>
      <div className="task-controls">
        {canEdit ? (
          <select
            value={task.status}
            onChange={(e) => onStatusChange(task._id, e.target.value)}
          >
            <option value="todo">To do</option>
            <option value="in_progress">In progress</option>
            <option value="done">Done</option>
          </select>
        ) : (
          <span className={`status-pill status-${task.status}`}>
            {task.status.replace('_', ' ')}
          </span>
        )}
        {canDelete && (
          <button
            onClick={() => onDelete(task._id)}
            className="btn-link-danger"
          >
            Delete
          </button>
        )}
      </div>
    </div>
  );
}
