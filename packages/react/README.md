# @fusionboard/react

React bindings for FusionBoard — provider, hooks, and accessible components.

## Installation

```bash
npm install @fusionboard/core @fusionboard/react
```

## Usage

### Provider

Wrap your app with `FusionBoardProvider`:

```tsx
import { LocalStorageAdapter } from '@fusionboard/core';
import { FusionBoardProvider } from '@fusionboard/react';

function App() {
  const [theme, setTheme] = useState(defaultLightTheme);
  return (
    <FusionBoardProvider storage={new LocalStorageAdapter('my-app')} theme={theme} onThemeChange={setTheme}>
      <Dashboard />
    </FusionBoardProvider>
  );
}
```

### Hooks

```tsx
import { useSavedViews, useGridChartSync, useTheme, useSystemTheme } from '@fusionboard/react';

function Dashboard() {
  // Views — with loading/error state
  const { views, saveView, applyView, deleteView, isLoading, error, clearError } = useSavedViews();

  // Theme toggle
  const { theme, toggleTheme } = useTheme();

  // Grid-chart sync (debounced, no self-notification)
  const { emitSelection } = useGridChartSync<Row>((rows) => updateChart(rows));

  // Auto-detect OS dark mode
  useSystemTheme((mode) => setTheme(mode === 'dark' ? darkTheme : lightTheme));
}
```

### Components

```tsx
import { SavedViewsDropdown, ExportButton } from '@fusionboard/react';

// Fully accessible with keyboard navigation and ARIA attributes
<SavedViewsDropdown
  onViewApplied={handleApply}
  onSaveCurrentView={getCurrentState}
/>

// Custom trigger via render prop
<SavedViewsDropdown
  renderTrigger={({ toggle, activeViewName }) => (
    <MyButton onClick={toggle}>{activeViewName ?? 'Views'}</MyButton>
  )}
/>

// i18n — override all UI strings
<SavedViewsDropdown
  labels={{
    placeholder: 'Gespeicherte Ansichten',
    noViews: 'Keine gespeicherten Ansichten',
    saveInputPlaceholder: 'Name der Ansicht...',
    saveButton: 'Speichern',
    deleteAriaLabel: (name) => `Ansicht löschen: ${name}`,
  }}
/>

// Export buttons — with children slot and disabled state
<ExportButton onClick={exportCsv} label="CSV" />
<ExportButton onClick={exportPdf} disabled={isLoading}>
  <PdfIcon /> Download PDF
</ExportButton>
```

## Peer Dependencies

- `react` >= 18.0.0
- `@fusionboard/core` >= 0.1.0
