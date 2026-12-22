// ScanCreate Component Unit Tests
// Yeh file ScanCreate component ke liye React Testing Library tests hai

import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ScanCreate from '../pages/ScanCreate';

describe('ScanCreate Component', () => {
  beforeEach(() => {
    // Mock the navigate function
    const navigate = jest.fn();
    // Override useNavigate
    // render with mocks
  });

  it('renders the form correctly', () => {
    const user = userEvent.setup();
    render(<ScanCreate />);

    // Check that form elements exist
    expect(screen.getByRole('textbox', { name: /scan title/i })).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: /language/i })).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: /code/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /scan code/i })).toBeInTheDocument();
  });

  it('loads a valid JavaScript example', () => {
    render(<ScanCreate />);

    fireEvent.click(screen.getByRole('button', { name: /load javascript example/i }));

    expect(screen.getByRole('textbox', { name: /code/i })).toHaveValue(
      expect.stringContaining('function getUserProfile')
    );
  });

  it('shows non-code warning when input is not recognized as code', () => {
    const user = userEvent.setup();
    render(<ScanCreate />);

    // Type something that doesn't look like code
    const codeInput = screen.getByRole('textbox', { name: /code/i });
    fireEvent.change(codeInput, { value: 'Just some plain text here' });

    // Non-code warning should appear
    expect(screen.getByText(/does not look like code/i)).toBeInTheDocument();
  });

  it('shows error when code is empty', async () => {
    const user = userEvent.setup();
    render(<ScanCreate />);

    const codeInput = screen.getByRole('textbox', { name: /code/i });
    fireEvent.change(codeInput, { value: '' });

    // Try to submit without code
    const form = screen.getByRole('form');
    fireEvent.submit(form);

    // Error should appear
    expect(screen.getByText(/code is required/i)).toBeInTheDocument();
  });

  it('submits form successfully with valid code', async () => {
    const user = userEvent.setup();
    render(<ScanCreate />);

    // Type valid code
    const codeInput = screen.getByRole('textbox', { name: /code/i });
    fireEvent.change(codeInput, { value: 'const x = 1;' });

    // Language select
    const languageSelect = screen.getByRole('combobox');
    fireEvent.change(languageSelect, { target: { value: 'javascript' } });

    // Submit
    const form = screen.getByRole('form');
    await user.form.submit(form);

    // Should navigate (mock navigate was called)
    expect(navigate).toHaveBeenCalled();
  });
});
