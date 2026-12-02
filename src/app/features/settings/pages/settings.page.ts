import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { environment } from '../../../../environments/environment';
import {
  FONT_SIZE_MAX,
  FONT_SIZE_MIN,
  ImageExportType,
  ImageFormatId,
  ImageQuality,
  LineSpacing,
  ThemePreference,
} from '../../../core/models/preferences.model';
import { PreferencesService } from '../../../core/services/preferences.service';
import { InstallCardComponent } from '../../../pwa/components/install-card.component';
import { IconComponent, IconName } from '../../../shared/components/icon/icon.component';
import { GospelService } from '../../gospel/services/gospel.service';
import { IMAGE_FORMATS } from '../../share/services/image-formats';
import { IMAGE_TEMPLATES } from '../../share/services/image-templates';
import { ReminderSettingsComponent } from '../components/reminder-settings.component';

/** Configurações: notificações, aparência, leitura, compartilhamento e aplicativo. */
@Component({
  selector: 'app-settings-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    RouterLink,
    IconComponent,
    ReminderSettingsComponent,
    InstallCardComponent,
  ],
  templateUrl: './settings.page.html',
})
export class SettingsPage {
  private readonly prefs = inject(PreferencesService);
  protected readonly gospel = inject(GospelService);
  protected readonly version = environment.appVersion;
  protected readonly templates = IMAGE_TEMPLATES;
  protected readonly formats = IMAGE_FORMATS;
  protected readonly fontMin = FONT_SIZE_MIN;
  protected readonly fontMax = FONT_SIZE_MAX;

  protected readonly themes: { value: ThemePreference; label: string; icon: IconName }[] = [
    { value: 'light', label: 'Claro', icon: 'sun' },
    { value: 'dark', label: 'Escuro', icon: 'moon' },
    { value: 'system', label: 'Sistema', icon: 'monitor' },
  ];
  protected readonly spacings: { value: LineSpacing; label: string }[] = [
    { value: 'compact', label: 'Compacto' },
    { value: 'normal', label: 'Normal' },
    { value: 'relaxed', label: 'Amplo' },
  ];

  protected readonly form = new FormGroup({
    preferredTheme: new FormControl<ThemePreference>(this.prefs.preferences().preferredTheme, {
      nonNullable: true,
    }),
    fontSize: new FormControl(this.prefs.preferences().fontSize, { nonNullable: true }),
    lineSpacing: new FormControl<LineSpacing>(this.prefs.preferences().lineSpacing, {
      nonNullable: true,
    }),
    preferredImageTemplate: new FormControl(this.prefs.preferences().preferredImageTemplate, {
      nonNullable: true,
    }),
    preferredImageFormat: new FormControl<ImageFormatId>(
      this.prefs.preferences().preferredImageFormat,
      {
        nonNullable: true,
      },
    ),
    imageQuality: new FormControl<ImageQuality>(this.prefs.preferences().imageQuality, {
      nonNullable: true,
    }),
    imageExportType: new FormControl<ImageExportType>(this.prefs.preferences().imageExportType, {
      nonNullable: true,
    }),
  });

  constructor() {
    this.form.valueChanges.pipe(takeUntilDestroyed()).subscribe((value) => {
      void this.prefs.update({
        ...value,
        fontSize: Number(value.fontSize ?? this.prefs.fontSize()),
      });
    });
  }
}
