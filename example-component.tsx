import React, { useState, useEffect } from 'react';

interface User {
  id: number;
  name: string;
  email: string;
}

interface UserProfileProps {
  userId: number;
  onUserLoad?: (user: User) => void;
  showEmail?: boolean;
}

/**
 * UserProfile Component
 * Displays user information fetched from an API
 */
export const UserProfile: React.FC<UserProfileProps> = ({ 
  userId, 
  onUserLoad,
  showEmail = true 
}) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [editedName, setEditedName] = useState('');

  useEffect(() => {
    const fetchUser = async () => {
      setLoading(true);
      setError(null);
      
      try {
        const response = await fetch(`https://api.example.com/users/${userId}`);
        
        if (!response.ok) {
          throw new Error('Failed to fetch user');
        }
        
        const userData = await response.json();
        setUser(userData);
        setEditedName(userData.name);
        
        if (onUserLoad) {
          onUserLoad(userData);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'An error occurred');
      } finally {
        setLoading(false);
      }
    };

    fetchUser();
  }, [userId, onUserLoad]);

  const handleEdit = () => {
    setIsEditing(true);
  };

  const handleSave = async () => {
    if (!user) return;

    try {
      const response = await fetch(`https://api.example.com/users/${user.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...user, name: editedName })
      });

      if (!response.ok) {
        throw new Error('Failed to update user');
      }

      const updatedUser = await response.json();
      setUser(updatedUser);
      setIsEditing(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save');
    }
  };

  const handleCancel = () => {
    if (user) {
      setEditedName(user.name);
    }
    setIsEditing(false);
  };

  if (loading) {
    return <div role="status">Loading user profile...</div>;
  }

  if (error) {
    return (
      <div role="alert" className="error">
        <h3>Error</h3>
        <p>{error}</p>
      </div>
    );
  }

  if (!user) {
    return <div>No user found</div>;
  }

  return (
    <div className="user-profile" data-testid="user-profile">
      <h2>User Profile</h2>
      
      {isEditing ? (
        <div className="edit-mode">
          <label htmlFor="user-name">Name:</label>
          <input
            id="user-name"
            type="text"
            value={editedName}
            onChange={(e) => setEditedName(e.target.value)}
            aria-label="Edit user name"
          />
          <button onClick={handleSave} aria-label="Save changes">
            Save
          </button>
          <button onClick={handleCancel} aria-label="Cancel editing">
            Cancel
          </button>
        </div>
      ) : (
        <div className="view-mode">
          <p>
            <strong>Name:</strong> {user.name}
          </p>
          {showEmail && (
            <p>
              <strong>Email:</strong> {user.email}
            </p>
          )}
          <button onClick={handleEdit} aria-label="Edit profile">
            Edit
          </button>
        </div>
      )}
    </div>
  );
};
