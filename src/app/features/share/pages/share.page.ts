import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  effect,
  inject,
  input,
  linkedSignal,
  resource,
  signal,
  viewChild,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { Gospel } from '../../../core/models/gospel.model';
import { ImageFormatId } from '../../../core/models/preferences.model';
import { PreferencesService } from '../../../core/services/preferences.service';
import { ToastService } from '../../../core/services/toast.service';
import { IconComponent } from '../../../shared/components/icon/icon.component';
import { formatLongDate } from '../../../shared/utils/date.utils';
import {
  joinVerses,
  referenceForSelection,
  splitVerses,
} from '../../../shared/utils/gospel-text.utils';
import { GospelService } from '../../gospel/services/gospel.service';
import { TemplateThumbnailComponent } from '../components/template-thumbnail.component';
import { GospelImageGenerator, RenderResult } from '../services/gospel-image-generator.service';
import { IMAGE_FORMATS, formatById } from '../services/image-formats';
import { ImageShareService } from '../services/image-share.service';
import { IMAGE_TEMPLATES, ImageContent, templateById } from '../services/image-templates';
import {
  VerseRange,
  defaultRange,
  isInRange,
  sliceRange,
  toggleRange,
} from '../services/verse-selection';

/** Compartilhar Evangelho: personalização e geração da arte. */
@Component({
  selector: 'app-share-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, IconComponent, TemplateThumbnailComponent],
  templateUrl: './share.page.html',
})
export class SharePage {
  readonly date = input.required<string>();

  private readonly gospelService = inject(GospelService);
  private readonly generator = inject(GospelImageGenerator);
  private readonly shareService = inject(ImageShareService);
  private readonly prefs = inject(PreferencesService);
  private readonly toast = inject(ToastService);

  protected readonly templates = IMAGE_TEMPLATES;
  protected readonly formats = IMAGE_FORMATS;
  private readonly previewCanvas = viewChild<ElementRef<HTMLCanvasElement>>('preview');

  protected readonly result = resource({
    params: () => this.date(),
    loader: ({ params }) => this.gospelService.getGospel(params),
  });

  protected readonly gospel = computed<Gospel | null>(() => {
    const value = this.result.hasValue() ? this.result.value() : undefined;
    return value?.status === 'ok' && value.gospel.readingDate === this.date() ? value.gospel : null;
  });
  protected readonly unavailableMessage = computed(() => {
    const value = this.result.hasValue() ? this.result.value() : undefined;
    return value?.status === 'unavailable' ? value.message : null;
  });
  protected readonly verses = computed(() => {
    const g = this.gospel();
    return g ? splitVerses(g.gospelText, g.biblicalReference) : [];
  });

  protected readonly range = linkedSignal<VerseRange>(() => defaultRange(this.verses()));
  protected readonly templateId = signal(this.prefs.preferences().preferredImageTemplate);
  protected readonly formatId = signal<ImageFormatId>(
    this.prefs.preferences().preferredImageFormat,
  );
  protected readonly fontsReady = signal(false);
  protected readonly busy = signal(false);
  protected readonly renderInfo = signal<RenderResult | null>(null);
  protected readonly canShareFiles = signal(false);

  protected readonly template = computed(() => templateById(this.templateId()));
  protected readonly format = computed(() => formatById(this.formatId()));
  protected readonly selectedVerses = computed(() => sliceRange(this.verses(), this.range()));
  protected readonly content = computed<ImageContent>(() => {
    const g = this.gospel();
    return {
      text: joinVerses(this.selectedVerses()),
      reference: g
        ? referenceForSelection(g.biblicalReference, this.verses(), this.selectedVerses())
        : '',
      dateLabel: formatLongDate(this.date()),
    };
  });
  protected readonly tooLong = computed(() => this.renderInfo()?.fits === false);
  protected readonly canExport = computed(
    () => !!this.gospel() && this.selectedVerses().length > 0 && !this.tooLong() && !this.busy(),
  );

  constructor() {
    this.canShareFiles.set(this.shareService.canShareFiles());
    void this.generator.ensureFonts().then(() => this.fontsReady.set(true));

    // A pré-visualização reflete imediatamente qualquer alteração.
    effect(() => {
      const canvas = this.previewCanvas()?.nativeElement;
      const content = this.content();
      const template = this.template();
      const format = this.format();
      this.fontsReady();
      if (!canvas || !this.gospel() || !content.text) return;
      try {
        this.renderInfo.set(this.generator.render(canvas, { template, format, content }));
      } catch {
        this.renderInfo.set(null);
      }
    });
  }

  protected backLink(): string {
    return this.gospelService.isToday(this.date()) ? '/hoje' : `/leitura/${this.date()}`;
  }

  protected isSelected(index: number): boolean {
    return isInRange(this.range(), index);
  }

  protected selectVerse(index: number): void {
    this.range.update((current) => toggleRange(current, index));
  }

  protected selectAll(): void {
    this.range.set({ start: 0, end: this.verses().length - 1 });
  }

  protected chooseTemplate(id: string): void {
    this.templateId.set(id);
  }

  protected chooseFormat(id: ImageFormatId): void {
    this.formatId.set(id);
  }

  protected async saveAsDefault(): Promise<void> {
    await this.prefs.update({
      preferredImageTemplate: this.templateId(),
      preferredImageFormat: this.formatId(),
    });
    this.toast.success('Modelo e formato salvos como padrão.');
  }

  private filename(): string {
    const ext = this.prefs.preferences().imageExportType === 'image/jpeg' ? 'jpg' : 'png';
    return `evangelho-${this.date()}-${this.templateId()}-${this.formatId()}.${ext}`;
  }

  private async createImage(): Promise<Blob | null> {
    const prefs = this.prefs.preferences();
    try {
      const { blob } = await this.generator.generate(
        { template: this.template(), format: this.format(), content: this.content() },
        prefs.imageExportType,
        prefs.imageQuality,
      );
      return blob;
    } catch (error) {
      this.toast.error(error instanceof Error ? error.message : 'Não foi possível gerar a imagem.');
      return null;
    }
  }

  protected async share(): Promise<void> {
    if (!this.canExport()) return;
    this.busy.set(true);
    try {
      const blob = await this.createImage();
      if (!blob) return;
      const { reference } = this.content();
      const outcome = await this.shareService.share(
        blob,
        this.filename(),
        `Evangelho do Dia — ${reference}`,
        `${reference} — Evangelho Diário`,
      );
      if (outcome === 'downloaded') {
        this.toast.show(
          'Seu navegador não permite compartilhar imagens diretamente. A imagem foi salva no aparelho para você enviar pelo app de sua preferência.',
          'info',
          { durationMs: 7000 },
        );
      } else if (outcome === 'shared') {
        this.toast.success(
          'Imagem pronta para compartilhar. Que a Palavra alcance muitos corações!',
        );
      }
    } finally {
      this.busy.set(false);
    }
  }

  protected async download(): Promise<void> {
    if (!this.canExport()) return;
    this.busy.set(true);
    try {
      const blob = await this.createImage();
      if (!blob) return;
      this.shareService.download(blob, this.filename());
      this.toast.success('Imagem salva.');
    } finally {
      this.busy.set(false);
    }
  }
}
