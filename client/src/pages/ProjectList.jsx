import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function ProjectList() {
  const { user } = useAuth();
  const [projects, setProjects] = useState(null);
  const [showCreate, setShowCreate] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState('');

  const load = async () => {
    try {
      const res = await api.get('/projects');
      setProjects(res.data.projects);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load projects');
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await api.post('/projects', { name, description });
      setName('');
      setDescription('');
      setShowCreate(false);
      await load();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to create project');
    }
  };

  if (!projects) return <div className="loading">Loading…</div>;

  return (
    <div>
      <div className="page-header">
        <h1>Projects</h1>
        <button
          onClick={() => setShowCreate(!showCreate)}
          className="btn-primary"
        >
          {showCreate ? 'Cancel' : 'New project'}
        </button>
      </div>

      {showCreate && (
        <form onSubmit={handleCreate} className="card">
          {error && <div className="error">{error}</div>}
          <label>
            Name
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              autoFocus
            />
          </label>
          <label>
            Description (optional)
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </label>
          <button type="submit" className="btn-primary">
            Create project
          </button>
        </form>
      )}

      {error && !showCreate && <div className="error">{error}</div>}

      {projects.length === 0 ? (
        <p className="empty">No projects yet. Create one to get started.</p>
      ) : (
        <div className="project-grid">
          {projects.map((p) => {
            const myMembership = p.members.find(
              (m) => m.user._id === user._id
            );
            return (
              <Link
                key={p._id}
                to={`/projects/${p._id}`}
                className="project-card"
              >
                <h3>{p.name}</h3>
                {p.description && <p className="muted">{p.description}</p>}
                <div className="project-meta">
                  <span>
                    {p.members.length} member
                    {p.members.length !== 1 ? 's' : ''}
                  </span>
                  {myMembership && (
                    <span className={`role-pill role-${myMembership.role}`}>
                      {myMembership.role}
                    </span>
                  )}
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
