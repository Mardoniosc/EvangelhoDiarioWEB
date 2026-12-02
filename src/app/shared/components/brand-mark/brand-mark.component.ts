import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/** Marca do aplicativo: livro aberto com cruz e brilho dourado. */
@Component({
  selector: 'app-brand-mark',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'inline-flex shrink-0', 'aria-hidden': 'true' },
  template: `
    <svg [attr.width]="size()" [attr.height]="size()" viewBox="0 0 64 64" focusable="false">
      <rect width="64" height="64" rx="16" fill="#1c2b4f" />
      <circle cx="32" cy="27" r="15" fill="#e9d9b4" opacity="0.16" />
      <path d="M32 12v20M25.5 19h13" stroke="#d9b871" stroke-width="3.2" stroke-linecap="round" />
      <path
        d="M12 38c7-3 14-3 20 1 6-4 13-4 20-1v13c-7-3-14-3-20 1-6-4-13-4-20-1z"
        fill="#f7f3ec"
      />
      <path d="M32 39v13" stroke="#c9a65a" stroke-width="1.6" />
    </svg>
  `,
})
export class BrandMarkComponent {
  readonly size = input(36);
}
