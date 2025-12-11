import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { getIssueDetail, updateIssueStatus, addIssueComment, getIssueComments } from '../services/api';
import { useToast } from '../context/ToastContext';
import { useAuth } from '../context/AuthContext';
import './IssueDetail.css';

const IssueDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { user } = useAuth();
  const [issue, setIssue] = useState(null);
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [newComment, setNewComment] = useState('');
  const [submittingComment, setSubmittingComment] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);

  const loadIssue = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const detail = await getIssueDetail(id);
      setIssue(detail);

      try {
        const issueComments = await getIssueComments(id);
        setComments(issueComments);
      } catch {
        setComments([]);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadIssue();
  }, [loadIssue]);

  const handleStatusChange = async (newStatus) => {
    if (user?.role !== 'houseowner') {
      showToast('Only homeowners can update issue status', 'error');
      return;
    }
    setUpdatingStatus(true);
    setError('');
    try {
      await updateIssueStatus(id, newStatus);
      setIssue((prev) => ({
        ...prev,
        status: newStatus,
      }));
      showToast('Status updated successfully', 'success');
    } catch (err) {
      setError(err.message);
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleAddComment = async (e) => {
    e.preventDefault();
    if (!newComment.trim()) {
      return;
    }

    setSubmittingComment(true);
    setError('');
    try {
      await addIssueComment(id, newComment);
      setNewComment('');
      const issueComments = await getIssueComments(id);
      setComments(issueComments);
      showToast('Comment added', 'success');
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmittingComment(false);
    }
  };

  const getStatusColor = (status) => {
    const colors = {
      open: '#e74c3c',
      in_progress: '#f39c12',
      resolved: '#27ae60',
      closed: '#7f8c8d',
    };
    return colors[status] || '#7f8c8d';
  };

  if (loading) {
    return <div className="issue-detail"><p>Loading...</p></div>;
  }

  if (error && !issue) {
    return (
      <div className="issue-detail">
        <p className="error">{error}</p>
        <button onClick={() => navigate(-1)} className="btn btn-primary">
          Go Back
        </button>
      </div>
    );
  }

  if (!issue) {
    return (
      <div className="issue-detail">
        <p>Issue not found</p>
        <button onClick={() => navigate(-1)} className="btn btn-primary">
          Go Back
        </button>
      </div>
    );
  }

  return (
    <div className="issue-detail">
      <div className="issue-detail-container">
        <div className="back-button">
          <button onClick={() => navigate(-1)} className="btn btn-secondary">
            Go Back
          </button>
        </div>

        <div className="issue-header">
          <h1>{issue.title}</h1>
          <div className="issue-meta">
            <span
              className="status-badge"
              style={{ backgroundColor: getStatusColor(issue.status) }}
            >
              {issue.status.toUpperCase()}
            </span>
            <span
              className="priority-badge"
              style={{
                backgroundColor:
                  issue.priority === 'high'
                    ? '#e74c3c'
                    : issue.priority === 'medium'
                    ? '#f39c12'
                    : '#27ae60',
              }}
            >
              {issue.priority.toUpperCase()}
            </span>
          </div>
        </div>

        {error && <div className="error-message">{error}</div>}

        <div className="issue-content">
          <div className="issue-main">
            <div className="issue-section">
              <h3>Details</h3>
              <p><strong>Property:</strong> {issue.property_title}</p>
              <p><strong>Address:</strong> {issue.address}</p>
              <p><strong>Reported by:</strong> {issue.tenant_name} ({issue.tenant_email})</p>
              <p><strong>Description:</strong> {issue.description}</p>
            </div>

            {user?.role === 'houseowner' && (
              <div className="issue-section status-update">
                <h3>Update Status</h3>
                <div className="status-buttons">
                  {['open', 'in_progress', 'resolved', 'closed'].map((status) => (
                    <button
                      key={status}
                      onClick={() => handleStatusChange(status)}
                      className={`btn ${issue.status === status ? 'active' : ''}`}
                      disabled={updatingStatus}
                    >
                      {status.replace('_', ' ')}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="comments-section">
            <h3>Comments</h3>

            {comments.length > 0 ? (
              <div className="comments-list">
                {comments.map((comment) => (
                  <div
                    key={comment.id}
                    className={`comment ${comment.role === 'houseowner' ? 'comment-owner' : 'comment-tenant'}`}
                  >
                    <div className="comment-header">
                      <strong>{comment.name || 'User'}</strong>
                      <span className="comment-role">
                        {comment.role === 'houseowner' ? 'Homeowner' : 'Tenant'}
                      </span>
                      <span className="comment-date">
                        {new Date(comment.created_at).toLocaleString()}
                      </span>
                    </div>
                    <p className="comment-text">{comment.comment}</p>
                  </div>
                ))}
              </div>
            ) : (
              <div className="no-comments">No comments yet</div>
            )}

            <form onSubmit={handleAddComment} className="comment-form">
              <textarea
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                placeholder="Add a comment..."
                rows="3"
              />
              <button type="submit" className="btn btn-primary" disabled={submittingComment}>
                {submittingComment ? 'Posting...' : 'Post Comment'}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};

export default IssueDetail;
