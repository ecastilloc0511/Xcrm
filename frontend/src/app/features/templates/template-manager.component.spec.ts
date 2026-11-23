import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { of } from 'rxjs';
import { TemplateManagerComponent } from './template-manager.component';
import { TemplateService } from '../../core/services/template.service';
import { TenantService } from '../../core/services/tenant.service';

describe('Template preview security', () => {
  it('renders useful markup while removing executable attributes from API content', async () => {
    await TestBed.configureTestingModule({
      imports: [TemplateManagerComponent],
      providers: [
        { provide: TemplateService, useValue: { getTemplates: () => of({ data: [] }) } },
        { provide: TenantService, useValue: { currentTenant: signal(null) } },
      ],
    }).compileComponents();
    const fixture = TestBed.createComponent(TemplateManagerComponent);
    fixture.componentInstance.previewData.set({
      template_code: 'welcome', name: 'Welcome', channel: 'email', is_customized: false,
      subject: 'Safe preview', body_text: null, variables_used: {},
      body_html: '<p id="preview-test">Welcome</p><img src="x" onerror="alert(1)"><a href="javascript:alert(1)">Link</a>',
    });
    fixture.detectChanges();
    const element: HTMLElement = fixture.nativeElement;
    expect(element.textContent).toContain('Welcome');
    expect(element.querySelector('img')?.hasAttribute('onerror')).toBe(false);
    expect(element.querySelector('a')?.getAttribute('href')).not.toBe('javascript:alert(1)');
  });
});
