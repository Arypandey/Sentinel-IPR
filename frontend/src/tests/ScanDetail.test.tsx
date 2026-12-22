// ScanDetail Component Unit Tests
// Yeh file ScanDetail component ke liye unit tests hai

import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ScanDetail from '../pages/ScanDetail';

describe('ScanDetail Component', () => {
  const mockScan = {
    _id: 'scan123',
    title: 'Test Scan',
    language: 'javascript',
    status: 'completed',
    qualityScore: 85,
    code: 'const x = 1;',
    createdAt: new Date(),
    __v: 0,
  };

  const mockReview = {
    _id: 'review123',
    scan: 'scan123',
    issues: [],
    qualityScore: 85,
    summary: 'No issues found!',
    aiExplanation: 'Code looks clean!',
    aiFixSuggestions: [],
    __v: 0,
  };

  it('renders scan details correctly', () => {
    render(<ScanDetail scan={mockScan} review={mockReview} />);

    // Check quality score displays
    expect(screen.getByText(/quality score: 85/i)).toBeInTheDocument();

    // Check issues count
    expect(screen.getByText(/1 issue|0 issues/i)).toBeInTheDocument();

    // Check language displays
    expect(screen.getByText(/javascript/i)).toBeInTheDocument();

    // Check status displays
    expect(screen.getByText(/completed/i)).toBeInTheDocument();
  });

  it('renders issues when present', () => {
    const mockReviewWithIssues = {
      ...mockReview,
      issues: [
        {
          id: 'issue1',
          type: 'security',
          severity: 'critical',
          title: 'SQL injection',
          description: 'Possible SQL injection detected',
          line: 1,
          suggestion: 'Use parameterized queries',
        },
      ],
    };

    render(<ScanDetail scan={mockScan} review={mockReviewWithIssues} />);

    expect(screen.getByText(/SQL injection/i)).toBeInTheDocument();
    expect(screen.getByText(/critical/i)).toBeInTheDocument();
    expect(screen.getByText(/possible sql injection/i)).toBeInTheDocument();
  });

  it('renders no issues message when review has no issues', () => {
    render(<ScanDetail scan={mockScan} review={mockReview} />);

    expect(screen.getByText(/no issues found!/i)).toBeInTheDocument();
  });

  it('renders AI explanation when available', () => {
    const mockReviewWithExplanation = {
      ...mockReview,
      aiExplanation: 'This code implements a login endpoint that handles user authentication.',
    };

    render(<ScanDetail scan={mockScan} review={mockReviewWithExplanation} />);

    expect(screen.getByText(/AI Explanation/i)).toBeInTheDocument();
    expect(screen.getByText(/This code implements/i)).toBeInTheDocument();
  });

  it('renders AI fix suggestions when available', () => {
    const mockReviewWithFixes = {
      ...mockReview,
      aiFixSuggestions: [
        'Use const instead of var for block-scoped variables',
        'Add parameterized queries to prevent SQL injection',
      ],
    };

    render(<ScanDetail scan={mockScan} review={mockReviewWithFixes} />);

    expect(screen.getByText(/AI Fix Suggestions/i)).toBeInTheDocument();
    expect(screen.getByText(/Use const instead of var/i)).toBeInTheDocument();
    expect(screen.getByText(/Add parameterized queries/i)).toBeInTheDocument();
  });

  it('shows loading state', () => {
    render(<ScanDetail scan={mockScan} review={mockReview} loading />);

    expect(screen.getByText(/Loading scan.../i)).toBeInTheDocument();
  });

  it('shows error state', () => {
    render(<ScanDetail scan={mockScan} review={mockReview} error="Scan not found" />);

    expect(screen.getByText(/Scan not found/i)).toBeInTheDocument();
  });
});
