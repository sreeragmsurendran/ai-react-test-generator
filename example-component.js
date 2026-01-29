"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.UserProfile = void 0;
const react_1 = __importStar(require("react"));
/**
 * UserProfile Component
 * Displays user information fetched from an API
 */
const UserProfile = ({ userId, onUserLoad, showEmail = true }) => {
    const [user, setUser] = (0, react_1.useState)(null);
    const [loading, setLoading] = (0, react_1.useState)(true);
    const [error, setError] = (0, react_1.useState)(null);
    const [isEditing, setIsEditing] = (0, react_1.useState)(false);
    const [editedName, setEditedName] = (0, react_1.useState)('');
    (0, react_1.useEffect)(() => {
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
            }
            catch (err) {
                setError(err instanceof Error ? err.message : 'An error occurred');
            }
            finally {
                setLoading(false);
            }
        };
        fetchUser();
    }, [userId, onUserLoad]);
    const handleEdit = () => {
        setIsEditing(true);
    };
    const handleSave = async () => {
        if (!user)
            return;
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
        }
        catch (err) {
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
        return (<div role="alert" className="error">
        <h3>Error</h3>
        <p>{error}</p>
      </div>);
    }
    if (!user) {
        return <div>No user found</div>;
    }
    return (<div className="user-profile" data-testid="user-profile">
      <h2>User Profile</h2>
      
      {isEditing ? (<div className="edit-mode">
          <label htmlFor="user-name">Name:</label>
          <input id="user-name" type="text" value={editedName} onChange={(e) => setEditedName(e.target.value)} aria-label="Edit user name"/>
          <button onClick={handleSave} aria-label="Save changes">
            Save
          </button>
          <button onClick={handleCancel} aria-label="Cancel editing">
            Cancel
          </button>
        </div>) : (<div className="view-mode">
          <p>
            <strong>Name:</strong> {user.name}
          </p>
          {showEmail && (<p>
              <strong>Email:</strong> {user.email}
            </p>)}
          <button onClick={handleEdit} aria-label="Edit profile">
            Edit
          </button>
        </div>)}
    </div>);
};
exports.UserProfile = UserProfile;
//# sourceMappingURL=example-component.js.map