"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const react_1 = __importDefault(require("react"));
const react_2 = require("@testing-library/react");
const user_event_1 = __importDefault(require("@testing-library/user-event"));
const UserProfile_1 = require("../UserProfile");
// Mock fetch globally
global.fetch = jest.fn();
const mockUser = {
    id: 1,
    name: 'John Doe',
    email: 'john@example.com'
};
describe('UserProfile Component', () => {
    beforeEach(() => {
        // Clear all mocks before each test
        jest.clearAllMocks();
    });
    afterEach(() => {
        jest.resetAllMocks();
    });
    describe('Rendering', () => {
        it('renders loading state initially', () => {
            global.fetch.mockImplementation(() => new Promise(() => { }) // Never resolves
            );
            (0, react_2.render)(<UserProfile_1.UserProfile userId={1}/>);
            expect(react_2.screen.getByRole('status')).toHaveTextContent('Loading user profile...');
        });
        it('renders user profile after successful fetch', async () => {
            global.fetch.mockResolvedValueOnce({
                ok: true,
                json: async () => mockUser
            });
            (0, react_2.render)(<UserProfile_1.UserProfile userId={1}/>);
            await (0, react_2.waitFor)(() => {
                expect(react_2.screen.getByText('User Profile')).toBeInTheDocument();
            });
            expect(react_2.screen.getByText(/Name:/)).toBeInTheDocument();
            expect(react_2.screen.getByText(mockUser.name)).toBeInTheDocument();
            expect(react_2.screen.getByText(/Email:/)).toBeInTheDocument();
            expect(react_2.screen.getByText(mockUser.email)).toBeInTheDocument();
        });
        it('renders without email when showEmail is false', async () => {
            global.fetch.mockResolvedValueOnce({
                ok: true,
                json: async () => mockUser
            });
            (0, react_2.render)(<UserProfile_1.UserProfile userId={1} showEmail={false}/>);
            await (0, react_2.waitFor)(() => {
                expect(react_2.screen.getByText(mockUser.name)).toBeInTheDocument();
            });
            expect(react_2.screen.queryByText(/Email:/)).not.toBeInTheDocument();
        });
    });
    describe('Error Handling', () => {
        it('displays error message when fetch fails', async () => {
            global.fetch.mockResolvedValueOnce({
                ok: false
            });
            (0, react_2.render)(<UserProfile_1.UserProfile userId={1}/>);
            await (0, react_2.waitFor)(() => {
                const alert = react_2.screen.getByRole('alert');
                expect(alert).toHaveTextContent('Failed to fetch user');
            });
        });
        it('displays error message when fetch throws', async () => {
            const errorMessage = 'Network error';
            global.fetch.mockRejectedValueOnce(new Error(errorMessage));
            (0, react_2.render)(<UserProfile_1.UserProfile userId={1}/>);
            await (0, react_2.waitFor)(() => {
                expect(react_2.screen.getByRole('alert')).toHaveTextContent(errorMessage);
            });
        });
        it('displays generic error for non-Error exceptions', async () => {
            global.fetch.mockRejectedValueOnce('String error');
            (0, react_2.render)(<UserProfile_1.UserProfile userId={1}/>);
            await (0, react_2.waitFor)(() => {
                expect(react_2.screen.getByRole('alert')).toHaveTextContent('An error occurred');
            });
        });
    });
    describe('API Integration', () => {
        it('fetches user data with correct userId', async () => {
            global.fetch.mockResolvedValueOnce({
                ok: true,
                json: async () => mockUser
            });
            (0, react_2.render)(<UserProfile_1.UserProfile userId={123}/>);
            await (0, react_2.waitFor)(() => {
                expect(global.fetch).toHaveBeenCalledWith('https://api.example.com/users/123');
            });
        });
        it('refetches user when userId changes', async () => {
            global.fetch.mockResolvedValue({
                ok: true,
                json: async () => mockUser
            });
            const { rerender } = (0, react_2.render)(<UserProfile_1.UserProfile userId={1}/>);
            await (0, react_2.waitFor)(() => {
                expect(global.fetch).toHaveBeenCalledWith('https://api.example.com/users/1');
            });
            rerender(<UserProfile_1.UserProfile userId={2}/>);
            await (0, react_2.waitFor)(() => {
                expect(global.fetch).toHaveBeenCalledWith('https://api.example.com/users/2');
            });
            expect(global.fetch).toHaveBeenCalledTimes(2);
        });
        it('calls onUserLoad callback when user is loaded', async () => {
            global.fetch.mockResolvedValueOnce({
                ok: true,
                json: async () => mockUser
            });
            const onUserLoad = jest.fn();
            (0, react_2.render)(<UserProfile_1.UserProfile userId={1} onUserLoad={onUserLoad}/>);
            await (0, react_2.waitFor)(() => {
                expect(onUserLoad).toHaveBeenCalledWith(mockUser);
            });
        });
    });
    describe('Edit Functionality', () => {
        beforeEach(async () => {
            global.fetch.mockResolvedValueOnce({
                ok: true,
                json: async () => mockUser
            });
        });
        it('enters edit mode when Edit button is clicked', async () => {
            (0, react_2.render)(<UserProfile_1.UserProfile userId={1}/>);
            await (0, react_2.waitFor)(() => {
                expect(react_2.screen.getByText(mockUser.name)).toBeInTheDocument();
            });
            const editButton = react_2.screen.getByRole('button', { name: /edit profile/i });
            await user_event_1.default.click(editButton);
            expect(react_2.screen.getByLabelText(/edit user name/i)).toBeInTheDocument();
            expect(react_2.screen.getByRole('button', { name: /save changes/i })).toBeInTheDocument();
            expect(react_2.screen.getByRole('button', { name: /cancel editing/i })).toBeInTheDocument();
        });
        it('updates input value when typing', async () => {
            (0, react_2.render)(<UserProfile_1.UserProfile userId={1}/>);
            await (0, react_2.waitFor)(() => {
                expect(react_2.screen.getByText(mockUser.name)).toBeInTheDocument();
            });
            await user_event_1.default.click(react_2.screen.getByRole('button', { name: /edit profile/i }));
            const input = react_2.screen.getByLabelText(/edit user name/i);
            await user_event_1.default.clear(input);
            await user_event_1.default.type(input, 'Jane Smith');
            expect(input.value).toBe('Jane Smith');
        });
        it('saves changes when Save button is clicked', async () => {
            const updatedUser = { ...mockUser, name: 'Jane Smith' };
            global.fetch
                .mockResolvedValueOnce({
                ok: true,
                json: async () => mockUser
            })
                .mockResolvedValueOnce({
                ok: true,
                json: async () => updatedUser
            });
            (0, react_2.render)(<UserProfile_1.UserProfile userId={1}/>);
            await (0, react_2.waitFor)(() => {
                expect(react_2.screen.getByText(mockUser.name)).toBeInTheDocument();
            });
            await user_event_1.default.click(react_2.screen.getByRole('button', { name: /edit profile/i }));
            const input = react_2.screen.getByLabelText(/edit user name/i);
            await user_event_1.default.clear(input);
            await user_event_1.default.type(input, 'Jane Smith');
            await user_event_1.default.click(react_2.screen.getByRole('button', { name: /save changes/i }));
            await (0, react_2.waitFor)(() => {
                expect(global.fetch).toHaveBeenCalledWith('https://api.example.com/users/1', expect.objectContaining({
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(updatedUser)
                }));
            });
            // Should exit edit mode
            expect(react_2.screen.queryByLabelText(/edit user name/i)).not.toBeInTheDocument();
        });
        it('cancels editing when Cancel button is clicked', async () => {
            (0, react_2.render)(<UserProfile_1.UserProfile userId={1}/>);
            await (0, react_2.waitFor)(() => {
                expect(react_2.screen.getByText(mockUser.name)).toBeInTheDocument();
            });
            await user_event_1.default.click(react_2.screen.getByRole('button', { name: /edit profile/i }));
            const input = react_2.screen.getByLabelText(/edit user name/i);
            await user_event_1.default.clear(input);
            await user_event_1.default.type(input, 'Jane Smith');
            await user_event_1.default.click(react_2.screen.getByRole('button', { name: /cancel editing/i }));
            // Should exit edit mode and restore original name
            expect(react_2.screen.queryByLabelText(/edit user name/i)).not.toBeInTheDocument();
            expect(react_2.screen.getByText(mockUser.name)).toBeInTheDocument();
        });
        it('displays error when save fails', async () => {
            global.fetch
                .mockResolvedValueOnce({
                ok: true,
                json: async () => mockUser
            })
                .mockResolvedValueOnce({
                ok: false
            });
            (0, react_2.render)(<UserProfile_1.UserProfile userId={1}/>);
            await (0, react_2.waitFor)(() => {
                expect(react_2.screen.getByText(mockUser.name)).toBeInTheDocument();
            });
            await user_event_1.default.click(react_2.screen.getByRole('button', { name: /edit profile/i }));
            const input = react_2.screen.getByLabelText(/edit user name/i);
            await user_event_1.default.clear(input);
            await user_event_1.default.type(input, 'Jane Smith');
            await user_event_1.default.click(react_2.screen.getByRole('button', { name: /save changes/i }));
            await (0, react_2.waitFor)(() => {
                expect(react_2.screen.getByRole('alert')).toHaveTextContent('Failed to update user');
            });
        });
    });
    describe('Accessibility', () => {
        beforeEach(async () => {
            global.fetch.mockResolvedValueOnce({
                ok: true,
                json: async () => mockUser
            });
        });
        it('has proper ARIA labels for interactive elements', async () => {
            (0, react_2.render)(<UserProfile_1.UserProfile userId={1}/>);
            await (0, react_2.waitFor)(() => {
                expect(react_2.screen.getByRole('button', { name: /edit profile/i })).toBeInTheDocument();
            });
            await user_event_1.default.click(react_2.screen.getByRole('button', { name: /edit profile/i }));
            expect(react_2.screen.getByLabelText(/edit user name/i)).toBeInTheDocument();
            expect(react_2.screen.getByRole('button', { name: /save changes/i })).toBeInTheDocument();
            expect(react_2.screen.getByRole('button', { name: /cancel editing/i })).toBeInTheDocument();
        });
        it('announces loading state with role="status"', () => {
            global.fetch.mockImplementation(() => new Promise(() => { }));
            (0, react_2.render)(<UserProfile_1.UserProfile userId={1}/>);
            expect(react_2.screen.getByRole('status')).toBeInTheDocument();
        });
        it('announces errors with role="alert"', async () => {
            global.fetch.mockRejectedValueOnce(new Error('Test error'));
            (0, react_2.render)(<UserProfile_1.UserProfile userId={1}/>);
            await (0, react_2.waitFor)(() => {
                expect(react_2.screen.getByRole('alert')).toBeInTheDocument();
            });
        });
    });
    describe('Edge Cases', () => {
        it('handles null user gracefully', async () => {
            global.fetch.mockResolvedValueOnce({
                ok: true,
                json: async () => null
            });
            (0, react_2.render)(<UserProfile_1.UserProfile userId={1}/>);
            await (0, react_2.waitFor)(() => {
                expect(react_2.screen.getByText('No user found')).toBeInTheDocument();
            });
        });
        it('handles undefined onUserLoad callback', async () => {
            global.fetch.mockResolvedValueOnce({
                ok: true,
                json: async () => mockUser
            });
            // Should not throw error when onUserLoad is undefined
            expect(() => {
                (0, react_2.render)(<UserProfile_1.UserProfile userId={1}/>);
            }).not.toThrow();
        });
        it('handles empty string in edit input', async () => {
            (0, react_2.render)(<UserProfile_1.UserProfile userId={1}/>);
            await (0, react_2.waitFor)(() => {
                expect(react_2.screen.getByText(mockUser.name)).toBeInTheDocument();
            });
            await user_event_1.default.click(react_2.screen.getByRole('button', { name: /edit profile/i }));
            const input = react_2.screen.getByLabelText(/edit user name/i);
            await user_event_1.default.clear(input);
            expect(input.value).toBe('');
        });
    });
});
//# sourceMappingURL=example-generated-test.js.map