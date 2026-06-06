import { Component, EventEmitter, Input, Output, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import type { SavedView, DashboardState } from '@fusionboard/core';
import { FusionBoardService } from './fusionboard.service';
import { Subscription } from 'rxjs';

/**
 * Dropdown component for managing saved dashboard views.
 *
 * @example
 * <fb-saved-views
 *   [getCurrentState]="getCurrentState"
 *   (viewApplied)="onViewApplied($event)"
 * ></fb-saved-views>
 */
@Component({
  selector: 'fb-saved-views',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="fb-saved-views" style="position: relative; display: inline-block">
      <button
        (click)="toggleOpen()"
        [attr.aria-expanded]="isOpen"
        aria-haspopup="listbox"
        class="fb-btn"
      >
        {{ activeView ? activeView.name : 'Saved Views' }}
      </button>

      <div *ngIf="isOpen" class="fb-dropdown" role="listbox" [attr.aria-label]="'Saved views'">
        <div *ngIf="views.length === 0" class="fb-dropdown-empty">No saved views</div>

        <div
          *ngFor="let view of views"
          class="fb-dropdown-item"
          role="option"
          [attr.aria-selected]="view.id === activeView?.id"
          tabindex="0"
          (click)="applyView(view)"
          (keydown.enter)="applyView(view)"
          (keydown.space)="applyView(view); $event.preventDefault()"
        >
          <span class="fb-dropdown-item-name">{{ view.name }}</span>
          <button
            class="fb-dropdown-delete"
            (click)="deleteView(view.id, $event)"
            [attr.aria-label]="'Delete ' + view.name"
          >
            &times;
          </button>
        </div>

        <div *ngIf="getCurrentState" class="fb-dropdown-save">
          <input
            [(ngModel)]="newViewName"
            placeholder="View name..."
            (keydown.enter)="saveView()"
            aria-label="New view name"
          />
          <button (click)="saveView()" [disabled]="!newViewName.trim()">Save</button>
        </div>
      </div>
    </div>
  `,
  styles: [
    `
      .fb-btn {
        padding: 8px 16px;
        cursor: pointer;
        border: 1px solid var(--fb-color-border, #e5e7eb);
        border-radius: 6px;
        background: var(--fb-color-surface, #f8fafc);
        color: var(--fb-color-text, #111827);
        font-family: var(--fb-font-family, Inter, sans-serif);
      }
      .fb-dropdown {
        position: absolute;
        top: 100%;
        left: 0;
        margin-top: 4px;
        min-width: 240px;
        background: var(--fb-color-background, #fff);
        border: 1px solid var(--fb-color-border, #e5e7eb);
        border-radius: 8px;
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
        z-index: 1000;
        padding: 8px;
      }
      .fb-dropdown-empty {
        padding: 8px;
        font-size: 14px;
        opacity: 0.6;
      }
      .fb-dropdown-item {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 6px 8px;
        border-radius: 4px;
        cursor: pointer;
      }
      .fb-dropdown-item:hover,
      .fb-dropdown-item:focus {
        background: var(--fb-color-surface, #f8fafc);
        outline: none;
      }
      .fb-dropdown-item[aria-selected='true'] {
        background: color-mix(in srgb, var(--fb-color-primary, #2563eb) 10%, transparent);
      }
      .fb-dropdown-delete {
        border: none;
        background: none;
        cursor: pointer;
        color: #ef4444;
        font-size: 16px;
      }
      .fb-dropdown-save {
        border-top: 1px solid var(--fb-color-border, #e5e7eb);
        margin-top: 8px;
        padding-top: 8px;
        display: flex;
        gap: 4px;
      }
      .fb-dropdown-save input {
        flex: 1;
        padding: 4px 8px;
        border: 1px solid var(--fb-color-border, #e5e7eb);
        border-radius: 4px;
        font-size: 13px;
      }
      .fb-dropdown-save button {
        padding: 4px 12px;
        border: none;
        border-radius: 4px;
        background: var(--fb-color-primary, #2563eb);
        color: #fff;
        cursor: pointer;
        font-size: 13px;
      }
      .fb-dropdown-save button:disabled {
        opacity: 0.5;
        cursor: not-allowed;
      }
    `,
  ],
})
export class SavedViewsDropdownComponent implements OnInit, OnDestroy {
  /** Function that returns the current dashboard state for saving. */
  @Input() getCurrentState?: () => DashboardState | undefined;
  /** Emitted when a view is applied. */
  @Output() viewApplied = new EventEmitter<SavedView>();

  views: SavedView[] = [];
  activeView: SavedView | null = null;
  isOpen = false;
  newViewName = '';
  private sub?: Subscription;

  constructor(private fb: FusionBoardService) {}

  ngOnInit(): void {
    this.sub = this.fb.views$.subscribe((views) => (this.views = views));
  }

  ngOnDestroy(): void {
    this.sub?.unsubscribe();
  }

  toggleOpen(): void {
    this.isOpen = !this.isOpen;
  }

  async applyView(view: SavedView): Promise<void> {
    const applied = await this.fb.applyView(view.id);
    if (applied) {
      this.activeView = applied;
      this.viewApplied.emit(applied);
    }
    this.isOpen = false;
  }

  async deleteView(id: string, event: Event): Promise<void> {
    event.stopPropagation();
    await this.fb.deleteView(id);
    if (this.activeView?.id === id) {
      this.activeView = null;
    }
  }

  async saveView(): Promise<void> {
    if (!this.newViewName.trim() || !this.getCurrentState) return;
    const state = this.getCurrentState();
    if (!state) return;
    await this.fb.saveView(this.newViewName.trim(), state);
    this.newViewName = '';
  }
}

/**
 * Simple export button component.
 *
 * @example
 * <fb-export-button label="CSV" (exportClick)="exportCsv()"></fb-export-button>
 */
@Component({
  selector: 'fb-export-button',
  standalone: true,
  template: `
    <button class="fb-btn" (click)="exportClick.emit()" [attr.aria-label]="'Export as ' + label">
      {{ label }}
    </button>
  `,
  styles: [
    `
      .fb-btn {
        padding: 8px 16px;
        cursor: pointer;
        border: 1px solid var(--fb-color-border, #e5e7eb);
        border-radius: 6px;
        background: var(--fb-color-surface, #f8fafc);
        color: var(--fb-color-text, #111827);
        font-family: var(--fb-font-family, Inter, sans-serif);
      }
      .fb-btn:hover {
        opacity: 0.85;
      }
    `,
  ],
})
export class ExportButtonComponent {
  @Input() label = 'Export';
  @Output() exportClick = new EventEmitter<void>();
}
