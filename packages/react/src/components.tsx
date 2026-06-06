import {
  useState,
  useRef,
  useEffect,
  useCallback,
  type CSSProperties,
  type ReactNode,
  type KeyboardEvent,
} from 'react';
import type { SavedView, DashboardState } from '@fusionboard/core';
import { useSavedViews } from './hooks';

/** Overridable UI labels for i18n support. */
export interface SavedViewsLabels {
  placeholder?: string;
  noViews?: string;
  saveInputPlaceholder?: string;
  saveButton?: string;
  deleteAriaLabel?: (viewName: string) => string;
}

export interface SavedViewsDropdownProps {
  /** Callback invoked when a view is applied from the dropdown. */
  onViewApplied?: (view: SavedView) => void;
  /** Function that returns the current dashboard state for saving. Return undefined to disable save. */
  onSaveCurrentView?: () => DashboardState | undefined;
  /** Inline styles for the wrapper element. */
  style?: CSSProperties;
  /** CSS class for the wrapper element. */
  className?: string;
  /** Custom trigger button renderer. Receives open state and toggle function. */
  renderTrigger?: (props: {
    isOpen: boolean;
    toggle: () => void;
    activeViewName: string | null;
  }) => ReactNode;
  /** Custom item renderer for each view in the list. */
  renderItem?: (props: {
    view: SavedView;
    isActive: boolean;
    onApply: () => void;
    onDelete: () => void;
  }) => ReactNode;
  /** Placeholder text when no view is active. Default: 'Saved Views' */
  placeholder?: string;
  /** Override all UI labels for i18n. */
  labels?: SavedViewsLabels;
}

/**
 * Dropdown component for managing saved dashboard views.
 * Fully accessible with ARIA attributes, keyboard navigation, and focus management.
 *
 * @example
 * <SavedViewsDropdown
 *   onViewApplied={handleViewApplied}
 *   onSaveCurrentView={getCurrentState}
 * />
 */
export function SavedViewsDropdown({
  onViewApplied,
  onSaveCurrentView,
  style,
  className,
  renderTrigger,
  renderItem,
  placeholder,
  labels,
}: SavedViewsDropdownProps) {
  const l = {
    placeholder: labels?.placeholder ?? placeholder ?? 'Saved Views',
    noViews: labels?.noViews ?? 'No saved views',
    saveInputPlaceholder: labels?.saveInputPlaceholder ?? 'View name...',
    saveButton: labels?.saveButton ?? 'Save',
    deleteAriaLabel: labels?.deleteAriaLabel ?? ((name: string) => `Delete view: ${name}`),
  };
  const { views, activeViewId, applyView, saveView, deleteView } = useSavedViews();
  const [isOpen, setIsOpen] = useState(false);
  const [newViewName, setNewViewName] = useState('');
  const [focusedIndex, setFocusedIndex] = useState(-1);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const activeViewName = activeViewId
    ? (views.find((v) => v.id === activeViewId)?.name ?? null)
    : null;

  // Close on outside click
  useEffect(() => {
    if (!isOpen) return;
    const handler = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsOpen(false);
        setFocusedIndex(-1);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [isOpen]);

  // Close on Escape
  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (!isOpen) {
        if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowDown') {
          e.preventDefault();
          setIsOpen(true);
          setFocusedIndex(0);
        }
        return;
      }

      switch (e.key) {
        case 'Escape':
          setIsOpen(false);
          setFocusedIndex(-1);
          break;
        case 'ArrowDown':
          e.preventDefault();
          setFocusedIndex((prev) => Math.min(prev + 1, views.length - 1));
          break;
        case 'ArrowUp':
          e.preventDefault();
          setFocusedIndex((prev) => Math.max(prev - 1, 0));
          break;
        case 'Enter':
        case ' ':
          e.preventDefault();
          if (focusedIndex >= 0 && focusedIndex < views.length) {
            handleApply(views[focusedIndex].id);
          }
          break;
        case 'Home':
          e.preventDefault();
          setFocusedIndex(0);
          break;
        case 'End':
          e.preventDefault();
          setFocusedIndex(views.length - 1);
          break;
      }
    },
    [isOpen, focusedIndex, views],
  );

  // Scroll focused item into view
  useEffect(() => {
    if (focusedIndex >= 0 && listRef.current) {
      const items = listRef.current.querySelectorAll('[role="option"]');
      items[focusedIndex]?.scrollIntoView({ block: 'nearest' });
    }
  }, [focusedIndex]);

  const handleApply = async (id: string) => {
    const view = await applyView(id);
    if (view) onViewApplied?.(view);
    setIsOpen(false);
    setFocusedIndex(-1);
  };

  const handleSave = async () => {
    if (!newViewName.trim() || !onSaveCurrentView) return;
    const dashboardState = onSaveCurrentView();
    if (!dashboardState) return;

    const view: SavedView = {
      id: `view_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      name: newViewName.trim(),
      dashboardState,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    await saveView(view);
    setNewViewName('');
  };

  const toggle = () => {
    setIsOpen(!isOpen);
    if (!isOpen) setFocusedIndex(0);
  };

  return (
    <div
      ref={dropdownRef}
      className={className}
      style={{ position: 'relative', display: 'inline-block', ...style }}
      onKeyDown={handleKeyDown}
    >
      {renderTrigger ? (
        renderTrigger({ isOpen, toggle, activeViewName })
      ) : (
        <button
          onClick={toggle}
          aria-haspopup="listbox"
          aria-expanded={isOpen}
          aria-label={activeViewName ? `Current view: ${activeViewName}` : l.placeholder}
          style={{
            padding: '8px 16px',
            cursor: 'pointer',
            border: '1px solid var(--fb-color-border, #e5e7eb)',
            borderRadius: '6px',
            background: 'var(--fb-color-surface, #f8fafc)',
            color: 'var(--fb-color-text, #111827)',
            fontFamily: 'var(--fb-font-family, Inter, sans-serif)',
          }}
        >
          {activeViewName ?? l.placeholder}
        </button>
      )}

      {isOpen && (
        <div
          ref={listRef}
          role="listbox"
          aria-label="Saved views"
          tabIndex={-1}
          style={{
            position: 'absolute',
            top: '100%',
            left: 0,
            marginTop: '4px',
            minWidth: '240px',
            maxHeight: '300px',
            overflowY: 'auto',
            background: 'var(--fb-color-background, #fff)',
            border: '1px solid var(--fb-color-border, #e5e7eb)',
            borderRadius: '8px',
            boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
            zIndex: 1000,
            padding: '8px',
          }}
        >
          {views.length === 0 && (
            <div style={{ padding: '8px', color: 'var(--fb-color-text, #666)', fontSize: '14px' }}>
              {l.noViews}
            </div>
          )}

          {views.map((view, index) =>
            renderItem ? (
              <div key={view.id}>
                {renderItem({
                  view,
                  isActive: view.id === activeViewId,
                  onApply: () => handleApply(view.id),
                  onDelete: () => deleteView(view.id),
                })}
              </div>
            ) : (
              <div
                key={view.id}
                role="option"
                aria-selected={view.id === activeViewId}
                tabIndex={-1}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '6px 8px',
                  borderRadius: '4px',
                  cursor: 'pointer',
                  background:
                    index === focusedIndex
                      ? 'var(--fb-color-surface, #f0f0f0)'
                      : view.id === activeViewId
                        ? 'var(--fb-color-primary, #2563eb)15'
                        : 'transparent',
                  outline:
                    index === focusedIndex ? '2px solid var(--fb-color-primary, #2563eb)' : 'none',
                  outlineOffset: '-2px',
                }}
              >
                <span onClick={() => handleApply(view.id)} style={{ flex: 1, cursor: 'pointer' }}>
                  {view.name}
                </span>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    deleteView(view.id);
                  }}
                  aria-label={l.deleteAriaLabel(view.name)}
                  style={{
                    border: 'none',
                    background: 'none',
                    cursor: 'pointer',
                    color: '#ef4444',
                    fontSize: '16px',
                    padding: '2px 6px',
                    borderRadius: '4px',
                  }}
                >
                  &times;
                </button>
              </div>
            ),
          )}

          {onSaveCurrentView && (
            <div
              style={{
                borderTop: '1px solid var(--fb-color-border, #e5e7eb)',
                marginTop: '8px',
                paddingTop: '8px',
              }}
            >
              <div style={{ display: 'flex', gap: '4px' }}>
                <input
                  type="text"
                  value={newViewName}
                  onChange={(e) => setNewViewName(e.target.value)}
                  placeholder={l.saveInputPlaceholder}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleSave();
                    e.stopPropagation();
                  }}
                  aria-label="New view name"
                  style={{
                    flex: 1,
                    padding: '4px 8px',
                    border: '1px solid var(--fb-color-border, #e5e7eb)',
                    borderRadius: '4px',
                    fontSize: '13px',
                  }}
                />
                <button
                  onClick={handleSave}
                  disabled={!newViewName.trim()}
                  aria-label={l.saveButton}
                  style={{
                    padding: '4px 12px',
                    border: 'none',
                    borderRadius: '4px',
                    background: 'var(--fb-color-primary, #2563eb)',
                    color: '#fff',
                    cursor: newViewName.trim() ? 'pointer' : 'not-allowed',
                    fontSize: '13px',
                    opacity: newViewName.trim() ? 1 : 0.5,
                  }}
                >
                  {l.saveButton}
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export interface ExportButtonProps {
  /** Click handler for the export action. */
  onClick: () => void;
  /** Button label. Default: 'Export' */
  label?: string;
  /** Inline styles. */
  style?: CSSProperties;
  /** CSS class name. */
  className?: string;
  /** Custom children to render instead of the label. */
  children?: ReactNode;
  /** Whether the button is disabled. */
  disabled?: boolean;
  /** Accessible description of the export action. */
  'aria-label'?: string;
}

/**
 * Configurable export button with accessibility support.
 *
 * @example
 * <ExportButton onClick={handleExportCsv} label="Export CSV" />
 * <ExportButton onClick={handleExportPdf}>
 *   <PdfIcon /> Download PDF
 * </ExportButton>
 */
export function ExportButton({
  onClick,
  label = 'Export',
  style,
  className,
  children,
  disabled = false,
  'aria-label': ariaLabel,
}: ExportButtonProps) {
  return (
    <button
      className={className}
      onClick={onClick}
      disabled={disabled}
      aria-label={ariaLabel ?? `Export as ${label}`}
      style={{
        padding: '8px 16px',
        cursor: disabled ? 'not-allowed' : 'pointer',
        border: '1px solid var(--fb-color-border, #e5e7eb)',
        borderRadius: '6px',
        background: 'var(--fb-color-surface, #f8fafc)',
        color: 'var(--fb-color-text, #111827)',
        fontFamily: 'var(--fb-font-family, Inter, sans-serif)',
        opacity: disabled ? 0.5 : 1,
        ...style,
      }}
    >
      {children ?? label}
    </button>
  );
}
