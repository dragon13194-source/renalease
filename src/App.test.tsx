import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { App } from './App';
import { STORAGE_KEY } from './store/storage';

describe('RenalEase Integration Flows', () => {
  beforeEach(() => {
    window.localStorage.removeItem(STORAGE_KEY);
  });

  it('blocks entry until the legal disclaimer checkbox is checked, then supports quick-add and Undo', () => {
    render(<App />);

    // Disclaimer gate blocks continuation initially
    const continueBtn = screen.getByRole('button', { name: /I Understand & Continue/i });
    expect((continueBtn as HTMLButtonElement).disabled).toBe(true);

    // Check acknowledgment box and proceed
    const checkbox = screen.getByRole('checkbox');
    fireEvent.click(checkbox);
    expect((continueBtn as HTMLButtonElement).disabled).toBe(false);
    fireEvent.click(continueBtn);

    // Skip optional targets -> enters Today tab with non-intrusive banner
    const skipBtn = screen.getByRole('button', { name: /Skip for Now/i });
    fireEvent.click(skipBtn);

    expect(screen.getByRole('heading', { name: 'Today' })).toBeTruthy();
    expect(screen.getByText(/Set your care team's daily targets/i)).toBeTruthy();
    expect(screen.getByTestId('fluid-total-value').textContent).toBe('0 oz');

    // Quick-Add +8 oz Water -> updates total and shows Undo toast
    fireEvent.click(screen.getByRole('button', { name: /\+8 oz Water/i }));
    expect(screen.getByTestId('fluid-total-value').textContent).toBe('8 oz');
    expect(screen.getByTestId('undo-toast')).toBeTruthy();

    // Click UNDO -> rolls fluid total cleanly back to 0 oz
    fireEvent.click(screen.getByTestId('undo-button'));
    expect(screen.getByTestId('fluid-total-value').textContent).toBe('0 oz');
  });
});
