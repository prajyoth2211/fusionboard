import { Directive, ElementRef, OnInit, OnDestroy } from '@angular/core';
import { themeToCSSSVariables, type ThemeConfig } from '@fusionboard/core';
import { FusionBoardService } from './fusionboard.service';
import { Subscription } from 'rxjs';

/**
 * Directive that automatically applies FusionBoard theme variables
 * to an AG Grid container element. Theme updates automatically.
 *
 * @example
 * <ag-grid-angular fbAgGrid ...></ag-grid-angular>
 */
@Directive({ selector: '[fbAgGrid]', standalone: true })
export class FbAgGridDirective implements OnInit, OnDestroy {
  private sub?: Subscription;

  constructor(
    private el: ElementRef<HTMLElement>,
    private fb: FusionBoardService,
  ) {}

  ngOnInit(): void {
    this.applyTheme(this.fb.getTheme());
    this.sub = this.fb.theme$.subscribe((theme) => this.applyTheme(theme));
  }

  ngOnDestroy(): void {
    this.sub?.unsubscribe();
  }

  private applyTheme(theme: ThemeConfig): void {
    const el = this.el.nativeElement;
    el.style.setProperty('--ag-foreground-color', theme.colors.text);
    el.style.setProperty('--ag-background-color', theme.colors.background);
    el.style.setProperty('--ag-header-background-color', theme.colors.surface);
    el.style.setProperty('--ag-border-color', theme.colors.border);
    el.style.setProperty('--ag-row-hover-color', theme.colors.surface);
    el.style.setProperty('--ag-selected-row-background-color', `${theme.colors.primary}20`);
    el.style.setProperty('--ag-font-family', theme.typography.fontFamily);
  }
}

/**
 * Directive that applies FusionBoard theme CSS custom properties
 * to a chart container element. Theme updates automatically.
 *
 * @example
 * <div fbChart><canvas #chart></canvas></div>
 */
@Directive({ selector: '[fbChart]', standalone: true })
export class FbChartDirective implements OnInit, OnDestroy {
  private sub?: Subscription;

  constructor(
    private el: ElementRef<HTMLElement>,
    private fb: FusionBoardService,
  ) {}

  ngOnInit(): void {
    this.applyTheme(this.fb.getTheme());
    this.sub = this.fb.theme$.subscribe((theme) => this.applyTheme(theme));
  }

  ngOnDestroy(): void {
    this.sub?.unsubscribe();
  }

  private applyTheme(theme: ThemeConfig): void {
    const vars = themeToCSSSVariables(theme);
    Object.entries(vars).forEach(([key, value]) => {
      this.el.nativeElement.style.setProperty(key, value);
    });
  }
}
