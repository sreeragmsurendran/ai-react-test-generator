import React from 'react';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { UserProfile } from '../UserProfile';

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
      (global.fetch as jest.Mock).mockImplementation(() => 
        new Promise(() => {}) // Never resolves
      );

      render(<UserProfile userId={1} />);

      expect(screen.getByRole('status')).toHaveTextContent('Loading user profile...');
    });

    it('renders user profile after successful fetch', async () => {
      (global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => mockUser
      });

      render(<UserProfile userId={1} />);

      await waitFor(() => {
        expect(screen.getByText('User Profile')).toBeInTheDocument();
      });

      expect(screen.getByText(/Name:/)).toBeInTheDocument();
      expect(screen.getByText(mockUser.name)).toBeInTheDocument();
      expect(screen.getByText(/Email:/)).toBeInTheDocument();
      expect(screen.getByText(mockUser.email)).toBeInTheDocument();
    });

    it('renders without email when showEmail is false', async () => {
      (global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => mockUser
      });

      render(<UserProfile userId={1} showEmail={false} />);

      await waitFor(() => {
        expect(screen.getByText(mockUser.name)).toBeInTheDocument();
      });

      expect(screen.queryByText(/Email:/)).not.toBeInTheDocument();
    });
  });

  describe('Error Handling', () => {
    it('displays error message when fetch fails', async () => {
      (global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: false
      });

      render(<UserProfile userId={1} />);

      await waitFor(() => {
        const alert = screen.getByRole('alert');
        expect(alert).toHaveTextContent('Failed to fetch user');
      });
    });

    it('displays error message when fetch throws', async () => {
      const errorMessage = 'Network error';
      (global.fetch as jest.Mock).mockRejectedValueOnce(new Error(errorMessage));

      render(<UserProfile userId={1} />);

      await waitFor(() => {
        expect(screen.getByRole('alert')).toHaveTextContent(errorMessage);
      });
    });

    it('displays generic error for non-Error exceptions', async () => {
      (global.fetch as jest.Mock).mockRejectedValueOnce('String error');

      render(<UserProfile userId={1} />);

      await waitFor(() => {
        expect(screen.getByRole('alert')).toHaveTextContent('An error occurred');
      });
    });
  });

  describe('API Integration', () => {
    it('fetches user data with correct userId', async () => {
      (global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => mockUser
      });

      render(<UserProfile userId={123} />);

      await waitFor(() => {
        expect(global.fetch).toHaveBeenCalledWith('https://api.example.com/users/123');
      });
    });

    it('refetches user when userId changes', async () => {
      (global.fetch as jest.Mock).mockResolvedValue({
        ok: true,
        json: async () => mockUser
      });

      const { rerender } = render(<UserProfile userId={1} />);

      await waitFor(() => {
        expect(global.fetch).toHaveBeenCalledWith('https://api.example.com/users/1');
      });

      rerender(<UserProfile userId={2} />);

      await waitFor(() => {
        expect(global.fetch).toHaveBeenCalledWith('https://api.example.com/users/2');
      });

      expect(global.fetch).toHaveBeenCalledTimes(2);
    });

    it('calls onUserLoad callback when user is loaded', async () => {
      (global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => mockUser
      });

      const onUserLoad = jest.fn();
      render(<UserProfile userId={1} onUserLoad={onUserLoad} />);

      await waitFor(() => {
        expect(onUserLoad).toHaveBeenCalledWith(mockUser);
      });
    });
  });

  describe('Edit Functionality', () => {
    beforeEach(async () => {
      (global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => mockUser
      });
    });

    it('enters edit mode when Edit button is clicked', async () => {
      render(<UserProfile userId={1} />);

      await waitFor(() => {
        expect(screen.getByText(mockUser.name)).toBeInTheDocument();
      });

      const editButton = screen.getByRole('button', { name: /edit profile/i });
      await userEvent.click(editButton);

      expect(screen.getByLabelText(/edit user name/i)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /save changes/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /cancel editing/i })).toBeInTheDocument();
    });

    it('updates input value when typing', async () => {
      render(<UserProfile userId={1} />);

      await waitFor(() => {
        expect(screen.getByText(mockUser.name)).toBeInTheDocument();
      });

      await userEvent.click(screen.getByRole('button', { name: /edit profile/i }));

      const input = screen.getByLabelText(/edit user name/i) as HTMLInputElement;
      await userEvent.clear(input);
      await userEvent.type(input, 'Jane Smith');

      expect(input.value).toBe('Jane Smith');
    });

    it('saves changes when Save button is clicked', async () => {
      const updatedUser = { ...mockUser, name: 'Jane Smith' };
      
      (global.fetch as jest.Mock)
        .mockResolvedValueOnce({
          ok: true,
          json: async () => mockUser
        })
        .mockResolvedValueOnce({
          ok: true,
          json: async () => updatedUser
        });

      render(<UserProfile userId={1} />);

      await waitFor(() => {
        expect(screen.getByText(mockUser.name)).toBeInTheDocument();
      });

      await userEvent.click(screen.getByRole('button', { name: /edit profile/i }));

      const input = screen.getByLabelText(/edit user name/i);
      await userEvent.clear(input);
      await userEvent.type(input, 'Jane Smith');

      await userEvent.click(screen.getByRole('button', { name: /save changes/i }));

      await waitFor(() => {
        expect(global.fetch).toHaveBeenCalledWith(
          'https://api.example.com/users/1',
          expect.objectContaining({
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(updatedUser)
          })
        );
      });

      // Should exit edit mode
      expect(screen.queryByLabelText(/edit user name/i)).not.toBeInTheDocument();
    });

    it('cancels editing when Cancel button is clicked', async () => {
      render(<UserProfile userId={1} />);

      await waitFor(() => {
        expect(screen.getByText(mockUser.name)).toBeInTheDocument();
      });

      await userEvent.click(screen.getByRole('button', { name: /edit profile/i }));

      const input = screen.getByLabelText(/edit user name/i) as HTMLInputElement;
      await userEvent.clear(input);
      await userEvent.type(input, 'Jane Smith');

      await userEvent.click(screen.getByRole('button', { name: /cancel editing/i }));

      // Should exit edit mode and restore original name
      expect(screen.queryByLabelText(/edit user name/i)).not.toBeInTheDocument();
      expect(screen.getByText(mockUser.name)).toBeInTheDocument();
    });

    it('displays error when save fails', async () => {
      (global.fetch as jest.Mock)
        .mockResolvedValueOnce({
          ok: true,
          json: async () => mockUser
        })
        .mockResolvedValueOnce({
          ok: false
        });

      render(<UserProfile userId={1} />);

      await waitFor(() => {
        expect(screen.getByText(mockUser.name)).toBeInTheDocument();
      });

      await userEvent.click(screen.getByRole('button', { name: /edit profile/i }));
      
      const input = screen.getByLabelText(/edit user name/i);
      await userEvent.clear(input);
      await userEvent.type(input, 'Jane Smith');

      await userEvent.click(screen.getByRole('button', { name: /save changes/i }));

      await waitFor(() => {
        expect(screen.getByRole('alert')).toHaveTextContent('Failed to update user');
      });
    });
  });

  describe('Accessibility', () => {
    beforeEach(async () => {
      (global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => mockUser
      });
    });

    it('has proper ARIA labels for interactive elements', async () => {
      render(<UserProfile userId={1} />);

      await waitFor(() => {
        expect(screen.getByRole('button', { name: /edit profile/i })).toBeInTheDocument();
      });

      await userEvent.click(screen.getByRole('button', { name: /edit profile/i }));

      expect(screen.getByLabelText(/edit user name/i)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /save changes/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /cancel editing/i })).toBeInTheDocument();
    });

    it('announces loading state with role="status"', () => {
      (global.fetch as jest.Mock).mockImplementation(() => new Promise(() => {}));

      render(<UserProfile userId={1} />);

      expect(screen.getByRole('status')).toBeInTheDocument();
    });

    it('announces errors with role="alert"', async () => {
      (global.fetch as jest.Mock).mockRejectedValueOnce(new Error('Test error'));

      render(<UserProfile userId={1} />);

      await waitFor(() => {
        expect(screen.getByRole('alert')).toBeInTheDocument();
      });
    });
  });

  describe('Edge Cases', () => {
    it('handles null user gracefully', async () => {
      (global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => null
      });

      render(<UserProfile userId={1} />);

      await waitFor(() => {
        expect(screen.getByText('No user found')).toBeInTheDocument();
      });
    });

    it('handles undefined onUserLoad callback', async () => {
      (global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => mockUser
      });

      // Should not throw error when onUserLoad is undefined
      expect(() => {
        render(<UserProfile userId={1} />);
      }).not.toThrow();
    });

    it('handles empty string in edit input', async () => {
      render(<UserProfile userId={1} />);

      await waitFor(() => {
        expect(screen.getByText(mockUser.name)).toBeInTheDocument();
      });

      await userEvent.click(screen.getByRole('button', { name: /edit profile/i }));

      const input = screen.getByLabelText(/edit user name/i);
      await userEvent.clear(input);

      expect((input as HTMLInputElement).value).toBe('');
    });
  });
});
