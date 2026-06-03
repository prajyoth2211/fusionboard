import { useState, useCallback, useRef, useEffect } from 'react';
import { AgGridReact } from 'ag-grid-react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';
import { Bar } from 'react-chartjs-2';
import type { ColDef, GridApi } from 'ag-grid-community';
import 'ag-grid-community/styles/ag-grid.css';
import 'ag-grid-community/styles/ag-theme-alpine.css';

import {
  LocalStorageAdapter,
  themeToCSSSVariables,
  defaultLightTheme,
  defaultDarkTheme,
  type DashboardState,
  type ThemeConfig,
} from '@fusionboard/core';
import { FusionBoardProvider, useSavedViews, useGridChartSync, SavedViewsDropdown, ExportButton } from '@fusionboard/react';
import { captureAgGridState, applyAgGridState } from '@fusionboard/ag-grid';
import { getChartJsColorPalette } from '@fusionboard/chartjs';
import { exportToCsv, exportToJson } from '@fusionboard/export';

import { salesData, type SalesRow } from './data';

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend);

const storage = new LocalStorageAdapter('fusionboard-demo');

const columnDefs: ColDef<SalesRow>[] = [
  { field: 'product', headerName: 'Product', sortable: true, filter: true },
  { field: 'region', headerName: 'Region', sortable: true, filter: true },
  { field: 'revenue', headerName: 'Revenue ($)', sortable: true, filter: 'agNumberColumnFilter' },
  { field: 'quantity', headerName: 'Quantity', sortable: true, filter: 'agNumberColumnFilter' },
  { field: 'date', headerName: 'Date', sortable: true, filter: true },
  { field: 'category', headerName: 'Category', sortable: true, filter: true },
];

function Dashboard() {
  const [theme, setTheme] = useState<ThemeConfig>(defaultLightTheme);
  const [selectedRows, setSelectedRows] = useState<SalesRow[]>(salesData);
  const gridRef = useRef<AgGridReact<SalesRow>>(null);

  const { emitSelection } = useGridChartSync<SalesRow>((rows) => {
    setSelectedRows(rows.length > 0 ? rows : salesData);
  });

  const { views } = useSavedViews();

  const onSelectionChanged = useCallback(() => {
    const api = gridRef.current?.api;
    if (!api) return;
    const rows = api.getSelectedRows() as SalesRow[];
    if (rows.length > 0) {
      emitSelection(rows);
      setSelectedRows(rows);
    } else {
      setSelectedRows(salesData);
    }
  }, [emitSelection]);

  const getCurrentState = useCallback((): DashboardState | undefined => {
    const api: GridApi | undefined = gridRef.current?.api;
    if (!api) return undefined;
    const gridState = captureAgGridState(api);
    return {
      id: `state_${Date.now()}`,
      name: '',
      gridState,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  }, []);

  const handleViewApplied = useCallback((view: { dashboardState: DashboardState }) => {
    const api: GridApi | undefined = gridRef.current?.api;
    if (!api || !view.dashboardState.gridState) return;
    applyAgGridState(api, view.dashboardState.gridState);
  }, []);

  const handleExportCsv = useCallback(() => {
    exportToCsv(selectedRows, { filename: 'sales-data.csv' });
  }, [selectedRows]);

  const handleExportJson = useCallback(() => {
    exportToJson(selectedRows, 'sales-data.json');
  }, [selectedRows]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev.mode === 'light' ? defaultDarkTheme : defaultLightTheme));
  }, []);

  const cssVars = themeToCSSSVariables(theme);

  useEffect(() => {
    const root = document.documentElement;
    Object.entries(cssVars).forEach(([key, value]) => {
      root.style.setProperty(key, value);
    });
  }, [cssVars]);

  const colors = getChartJsColorPalette(theme);

  const chartData = {
    labels: selectedRows.map((r) => r.product),
    datasets: [
      {
        label: 'Revenue ($)',
        data: selectedRows.map((r) => r.revenue),
        backgroundColor: colors.slice(0, selectedRows.length),
        borderColor: colors.slice(0, selectedRows.length),
        borderWidth: 1,
      },
    ],
  };

  const chartOptions = {
    responsive: true,
    plugins: {
      legend: { labels: { color: theme.colors.text } },
      title: {
        display: true,
        text: selectedRows.length < salesData.length ? 'Revenue (Selected)' : 'Revenue (All Products)',
        color: theme.colors.text,
      },
    },
    scales: {
      x: {
        ticks: { color: theme.colors.text },
        grid: { color: theme.colors.border },
      },
      y: {
        ticks: { color: theme.colors.text },
        grid: { color: theme.colors.border },
      },
    },
  };

  return (
    <div className="dashboard">
      <div className="dashboard-header">
        <h1 className="dashboard-title">FusionBoard Demo</h1>
        <div className="toolbar">
          <SavedViewsDropdown
            onViewApplied={handleViewApplied}
            onSaveCurrentView={getCurrentState}
          />
          <ExportButton onClick={handleExportCsv} label="CSV" />
          <ExportButton onClick={handleExportJson} label="JSON" />
          <button className="theme-toggle" onClick={toggleTheme}>
            {theme.mode === 'light' ? 'Dark' : 'Light'} Mode
          </button>
        </div>
      </div>

      <div className="grid-section">
        <div
          className={`ag-theme-alpine${theme.mode === 'dark' ? '-dark' : ''}`}
          style={{ height: 400, width: '100%' }}
        >
          <AgGridReact<SalesRow>
            ref={gridRef}
            rowData={salesData}
            columnDefs={columnDefs}
            rowSelection="multiple"
            onSelectionChanged={onSelectionChanged}
            getRowId={(params) => params.data.id}
            animateRows
          />
        </div>
      </div>

      <div className="chart-section" style={{ background: theme.colors.surface }}>
        <Bar data={chartData} options={chartOptions} />
      </div>

      {views.length > 0 && (
        <div style={{ marginTop: 16, fontSize: 14, color: theme.colors.text }}>
          {views.length} saved view{views.length !== 1 ? 's' : ''}
        </div>
      )}
    </div>
  );
}

export default function App() {
  const [theme, setTheme] = useState<ThemeConfig>(defaultLightTheme);

  return (
    <FusionBoardProvider storage={storage} theme={theme} onThemeChange={setTheme}>
      <Dashboard />
    </FusionBoardProvider>
  );
}
