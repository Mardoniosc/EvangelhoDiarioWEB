import { TestBed } from '@angular/core/testing';
import { ImageShareService } from './image-share.service';

describe('ImageShareService', () => {
  let service: ImageShareService;
  const blob = new Blob(['png'], { type: 'image/png' });

  beforeEach(() => {
    service = TestBed.inject(ImageShareService);
    URL.createObjectURL = vi.fn(() => 'blob:teste');
    URL.revokeObjectURL = vi.fn();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    Reflect.deleteProperty(navigator, 'share');
    Reflect.deleteProperty(navigator, 'canShare');
  });

  it('compartilha o arquivo pela Web Share API quando suportada', async () => {
    const share = vi.fn().mockResolvedValue(undefined);
    Object.assign(navigator, { share, canShare: () => true });
    const outcome = await service.share(blob, 'evangelho.png', 'Título', 'Texto');
    expect(outcome).toBe('shared');
    const data = share.mock.calls[0][0] as ShareData;
    expect(data.files?.[0].name).toBe('evangelho.png');
    expect(data.files?.[0].type).toBe('image/png');
  });

  it('respeita o cancelamento pelo usuário', async () => {
    Object.assign(navigator, {
      share: vi.fn().mockRejectedValue(new DOMException('cancelado', 'AbortError')),
      canShare: () => true,
    });
    expect(await service.share(blob, 'e.png', 't', 'x')).toBe('cancelled');
  });

  it('faz download quando o navegador não compartilha arquivos', async () => {
    const click = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(() => undefined);
    expect(service.canShareFiles()).toBe(false);
    expect(await service.share(blob, 'evangelho.png', 't', 'x')).toBe('downloaded');
    expect(click).toHaveBeenCalled();
    expect(URL.createObjectURL).toHaveBeenCalledWith(blob);
  });
});
