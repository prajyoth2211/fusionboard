import { Component, OnInit, OnDestroy, ViewChild, ElementRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { bootstrapApplication } from '@angular/platform-browser';
import { AgGridModule } from 'ag-grid-angular';
import type { ColDef, GridApi, GridReadyEvent, SelectionChangedEvent } from 'ag-grid-community';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarController,
  BarElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';

import {
  LocalStorageAdapter,
  themeToCSSSVariables,
  defaultLightTheme,
  defaultDarkTheme,
  type ThemeConfig,
  type DashboardState,
  type SavedView,
} from '@fusionboard/core';
import { FusionBoardService, FUSIONBOARD_STORAGE } from '@fusionboard/angular';
import { captureAgGridState, applyAgGridState } from '@fusionboard/ag-grid';
import { getChartJsColorPalette } from '@fusionboard/chartjs';
import { exportToCsv, exportToJson } from '@fusionboard/export';

ChartJS.register(CategoryScale, LinearScale, BarController, BarElement, Title, Tooltip, Legend);

interface SalesRow {
  id: string;
  product: string;
  region: string;
  revenue: number;
  quantity: number;
  date: string;
  category: string;
}

const salesData: SalesRow[] = [
  { id: '1', product: 'Widget A', region: 'North', revenue: 12500, quantity: 250, date: '2024-01-15', category: 'Widgets' },
  { id: '2', product: 'Widget B', region: 'South', revenue: 8900, quantity: 178, date: '2024-01-20', category: 'Widgets' },
  { id: '3', product: 'Gadget X', region: 'East', revenue: 15600, quantity: 312, date: '2024-02-01', category: 'Gadgets' },
  { id: '4', product: 'Gadget Y', region: 'West', revenue: 9200, quantity: 184, date: '2024-02-10', category: 'Gadgets' },
  { id: '5', product: 'Tool Alpha', region: 'North', revenue: 22000, quantity: 440, date: '2024-02-15', category: 'Tools' },
  { id: '6', product: 'Tool Beta', region: 'South', revenue: 18500, quantity: 370, date: '2024-03-01', category: 'Tools' },
  { id: '7', product: 'Widget C', region: 'East', revenue: 7600, quantity: 152, date: '2024-03-05', category: 'Widgets' },
  { id: '8', product: 'Gadget Z', region: 'West', revenue: 13400, quantity: 268, date: '2024-03-12', category: 'Gadgets' },
  { id: '9', product: 'Tool Gamma', region: 'North', revenue: 28000, quantity: 560, date: '2024-03-20', category: 'Tools' },
  { id: '10', product: 'Widget D', region: 'South', revenue: 11200, quantity: 224, date: '2024-04-01', category: 'Widgets' },
  { id: '11', product: 'Gadget W', region: 'East', revenue: 16800, quantity: 336, date: '2024-04-10', category: 'Gadgets' },
  { id: '12', product: 'Tool Delta', region: 'West', revenue: 24500, quantity: 490, date: '2024-04-15', category: 'Tools' },
];

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, FormsModule, AgGridModule],
  providers: [
    FusionBoardService,
    { provide: FUSIONBOARD_STORAGE, useValue: new LocalStorageAdapter('fusionboard-angular-demo') },
  ],
  template: `
    <div class="dashboard">
      <div class="dashboard-header">
        <h1>FusionBoard Angular Demo</h1>
        <div class="toolbar">
          <select (change)="onViewSelected($event)" aria-label="Saved views">
            <option value="">Saved Views</option>
            <option *ngFor="let view of views" [value]="view.id">{{ view.name }}</option>
          </select>
          <button (click)="saveCurrentView()">Save View</button>
          <button (click)="exportCsv()">CSV</button>
          <button (click)="exportJson()">JSON</button>
          <button (click)="toggleTheme()">{{ theme.mode === 'light' ? 'Dark' : 'Light' }} Mode</button>
        </div>
      </div>

      <div class="grid-section">
        <ag-grid-angular
          [class]="'ag-theme-alpine' + (theme.mode === 'dark' ? '-dark' : '')"
          style="width: 100%; height: 400px;"
          [rowData]="rowData"
          [columnDefs]="columnDefs"
          [rowSelection]="'multiple'"
          (gridReady)="onGridReady($event)"
          (selectionChanged)="onSelectionChanged($event)"
          [getRowId]="getRowId"
          [animateRows]="true"
        ></ag-grid-angular>
      </div>

      <div class="chart-section" [style.background]="theme.colors.surface">
        <canvas #chartCanvas></canvas>
      </div>
    </div>
  `,
})
class AppComponent implements OnInit, OnDestroy {
  @ViewChild('chartCanvas', { static: true }) chartCanvas!: ElementRef<HTMLCanvasElement>;

  theme: ThemeConfig = defaultLightTheme;
  views: SavedView[] = [];
  rowData = salesData;
  selectedRows: SalesRow[] = salesData;
  chart: ChartJS | null = null;
  private gridApi: GridApi | null = null;
  private viewsSub?: { unsubscribe: () => void };

  columnDefs: ColDef<SalesRow>[] = [
    { field: 'product', headerName: 'Product', sortable: true, filter: true },
    { field: 'region', headerName: 'Region', sortable: true, filter: true },
    { field: 'revenue', headerName: 'Revenue ($)', sortable: true, filter: 'agNumberColumnFilter' },
    { field: 'quantity', headerName: 'Quantity', sortable: true, filter: 'agNumberColumnFilter' },
    { field: 'date', headerName: 'Date', sortable: true, filter: true },
    { field: 'category', headerName: 'Category', sortable: true, filter: true },
  ];

  getRowId = (params: { data: SalesRow }) => params.data.id;

  constructor(private fbService: FusionBoardService) {}

  ngOnInit() {
    this.applyThemeVars();
    this.viewsSub = this.fbService.views$.subscribe((views) => {
      this.views = views;
    });
    this.fbService.theme$.subscribe((theme) => {
      this.theme = theme;
      this.applyThemeVars();
      this.updateChart();
    });
    this.createChart();
  }

  ngOnDestroy() {
    this.viewsSub?.unsubscribe();
    this.chart?.destroy();
  }

  onGridReady(params: GridReadyEvent) {
    this.gridApi = params.api;
  }

  onSelectionChanged(_event: SelectionChangedEvent) {
    if (!this.gridApi) return;
    const rows = this.gridApi.getSelectedRows() as SalesRow[];
    this.selectedRows = rows.length > 0 ? rows : salesData;
    this.fbService.emitGridSelection(this.selectedRows);
    this.updateChart();
  }

  toggleTheme() {
    this.fbService.toggleTheme();
  }

  async saveCurrentView() {
    if (!this.gridApi) return;
    const name = prompt('View name:');
    if (!name) return;
    const gridState = captureAgGridState(this.gridApi);
    const dashboardState: DashboardState = {
      id: `state_${Date.now()}`,
      name,
      gridState,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    await this.fbService.saveView(name, dashboardState);
  }

  async onViewSelected(event: Event) {
    const id = (event.target as HTMLSelectElement).value;
    if (!id || !this.gridApi) return;
    const view = await this.fbService.applyView(id);
    if (view?.dashboardState.gridState) {
      applyAgGridState(this.gridApi, view.dashboardState.gridState);
    }
  }

  exportCsv() {
    exportToCsv(this.selectedRows, { filename: 'sales-data.csv' });
  }

  exportJson() {
    exportToJson(this.selectedRows, 'sales-data.json');
  }

  private applyThemeVars() {
    const vars = themeToCSSSVariables(this.theme);
    Object.entries(vars).forEach(([key, value]) => {
      document.documentElement.style.setProperty(key, value);
    });
  }

  private createChart() {
    const colors = getChartJsColorPalette(this.theme);
    this.chart = new ChartJS(this.chartCanvas.nativeElement, {
      type: 'bar',
      data: {
        labels: this.selectedRows.map((r) => r.product),
        datasets: [{
          label: 'Revenue ($)',
          data: this.selectedRows.map((r) => r.revenue),
          backgroundColor: colors,
          borderColor: colors,
          borderWidth: 1,
        }],
      },
      options: {
        responsive: true,
        plugins: {
          legend: { labels: { color: this.theme.colors.text } },
          title: { display: true, text: 'Revenue by Product', color: this.theme.colors.text },
        },
        scales: {
          x: { ticks: { color: this.theme.colors.text }, grid: { color: this.theme.colors.border } },
          y: { ticks: { color: this.theme.colors.text }, grid: { color: this.theme.colors.border } },
        },
      },
    });
  }

  private updateChart() {
    if (!this.chart) return;
    const colors = getChartJsColorPalette(this.theme);
    this.chart.data.labels = this.selectedRows.map((r) => r.product);
    this.chart.data.datasets[0].data = this.selectedRows.map((r) => r.revenue);
    this.chart.data.datasets[0].backgroundColor = colors;
    this.chart.data.datasets[0].borderColor = colors;
    if (this.chart.options.plugins?.legend?.labels) {
      this.chart.options.plugins.legend.labels.color = this.theme.colors.text;
    }
    if (this.chart.options.plugins?.title) {
      this.chart.options.plugins.title.color = this.theme.colors.text;
      this.chart.options.plugins.title.text =
        this.selectedRows.length < salesData.length ? 'Revenue (Selected)' : 'Revenue (All Products)';
    }
    this.chart.update();
  }
}

bootstrapApplication(AppComponent).catch((err) => console.error(err));
