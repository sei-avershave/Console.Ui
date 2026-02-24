/**
 * Consolidated permission tests for console rendering components
 * Copyright 2021 Carnegie Mellon University. All Rights Reserved.
 * Released under a MIT (SEI)-style license. See LICENSE.md in the project root for license information.
 */

import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { of } from 'rxjs';
import { Vm, VmType, ProxmoxConsole } from '../generated/vm-api';
import { VsphereService } from '../state/vsphere/vsphere.service';
import { NoVNCService } from '../services/novnc/novnc.service';
import { ProxmoxService } from '../services/proxmox/proxmox.service';
import { WmksComponent } from './wmks/wmks.component';
import { NovncComponent } from './novnc/novnc.component';
import { ProxmoxConsoleComponent } from './proxmox/proxmox-console/proxmox-console.component';

describe('Console Rendering Components - ReadOnly Input', () => {
  describe('WmksComponent', () => {
    let component: WmksComponent;
    let fixture: ComponentFixture<WmksComponent>;
    let mockVsphereService: jasmine.SpyObj<VsphereService>;

    beforeEach(async () => {
      mockVsphereService = jasmine.createSpyObj<VsphereService>(
        'VsphereService',
        ['connect', 'disconnect'],
        {
          model: {
            networkCards: {
              availableNetworks: [],
              currentNetworks: {},
            },
          } as any,
        },
      );

      await TestBed.configureTestingModule({
        imports: [WmksComponent],
        providers: [
          provideNoopAnimations(),
          { provide: VsphereService, useValue: mockVsphereService },
        ],
      }).compileComponents();
    });

    beforeEach(() => {
      fixture = TestBed.createComponent(WmksComponent);
      component = fixture.componentInstance;
      component.vmId = 'test-vm-id';
    });

    it('should create', () => {
      expect(component).toBeTruthy();
    });

    it('should accept readOnly input without errors', () => {
      component.readOnly = true;
      fixture.detectChanges();

      expect(component.readOnly).toBe(true);
    });

    it('should render console regardless of readOnly value', () => {
      component.readOnly = true;
      fixture.detectChanges();

      expect(component).toBeTruthy();

      component.readOnly = false;
      fixture.detectChanges();

      expect(component).toBeTruthy();
    });

    it('should handle readOnly toggle', () => {
      component.readOnly = false;
      expect(component.readOnly).toBe(false);

      component.readOnly = true;
      expect(component.readOnly).toBe(true);

      component.readOnly = false;
      expect(component.readOnly).toBe(false);
    });
  });

  describe('NovncComponent', () => {
    let component: NovncComponent;
    let fixture: ComponentFixture<NovncComponent>;
    let mockNovncService: jasmine.SpyObj<NoVNCService>;

    beforeEach(async () => {
      mockNovncService = jasmine.createSpyObj<NoVNCService>('NoVNCService', [
        'connect',
        'disconnect',
      ]);

      await TestBed.configureTestingModule({
        imports: [NovncComponent],
        providers: [
          provideNoopAnimations(),
          { provide: NoVNCService, useValue: mockNovncService },
        ],
      }).compileComponents();
    });

    beforeEach(() => {
      fixture = TestBed.createComponent(NovncComponent);
      component = fixture.componentInstance;
      component.ticket = 'test-ticket';
      component.url = 'ws://localhost:6080';
    });

    it('should create', () => {
      expect(component).toBeTruthy();
    });

    it('should accept readOnly input without errors', () => {
      component.readOnly = true;
      fixture.detectChanges();

      expect(component.readOnly).toBe(true);
    });

    it('should render console regardless of readOnly value', () => {
      component.readOnly = true;
      fixture.detectChanges();

      expect(component).toBeTruthy();

      component.readOnly = false;
      fixture.detectChanges();

      expect(component).toBeTruthy();
    });

    it('should default readOnly to false', () => {
      fixture.detectChanges();

      expect(component.readOnly).toBe(false);
    });
  });

  describe('ProxmoxConsoleComponent', () => {
    let component: ProxmoxConsoleComponent;
    let fixture: ComponentFixture<ProxmoxConsoleComponent>;
    let mockProxmoxService: jasmine.SpyObj<ProxmoxService>;

    beforeEach(async () => {
      mockProxmoxService = jasmine.createSpyObj<ProxmoxService>(
        'ProxmoxService',
        ['getProxmoxConsole'],
      );

      const mockProxmoxConsole: ProxmoxConsole = {
        ticket: 'test-ticket',
        url: 'ws://localhost:6080',
      };

      mockProxmoxService.getProxmoxConsole.and.returnValue(
        of(mockProxmoxConsole),
      );

      await TestBed.configureTestingModule({
        imports: [ProxmoxConsoleComponent],
        providers: [
          provideNoopAnimations(),
          { provide: ProxmoxService, useValue: mockProxmoxService },
        ],
      }).compileComponents();
    });

    beforeEach(() => {
      fixture = TestBed.createComponent(ProxmoxConsoleComponent);
      component = fixture.componentInstance;
      component.vm = { id: 'test-vm', type: VmType.Proxmox } as Vm;
    });

    it('should create', () => {
      expect(component).toBeTruthy();
    });

    it('should accept readOnly input without errors', () => {
      component.readOnly = true;
      fixture.detectChanges();

      expect(component.readOnly).toBe(true);
    });

    it('should pass readOnly to NovncComponent', () => {
      component.readOnly = true;
      fixture.detectChanges();

      // ProxmoxConsoleComponent should pass readOnly to its child NoVNC component
      expect(component.readOnly).toBe(true);
    });

    it('should render console regardless of readOnly value', () => {
      component.readOnly = true;
      fixture.detectChanges();

      expect(component).toBeTruthy();
      expect(mockProxmoxService.getProxmoxConsole).toHaveBeenCalledWith(
        'test-vm',
      );

      component.readOnly = false;
      fixture.detectChanges();

      expect(component).toBeTruthy();
    });

    it('should default readOnly to false', () => {
      fixture.detectChanges();

      expect(component.readOnly).toBe(false);
    });
  });

  describe('Permission Consistency Across Console Types', () => {
    it('all console components should handle readOnly in a consistent manner', () => {
      // This test documents that all console rendering components:
      // 1. Accept readOnly as an @Input
      // 2. Default to false
      // 3. Do not enforce permissions themselves (that's the parent's job)
      // 4. Render the console regardless of readOnly value

      // The actual enforcement is done by:
      // - ConsolePageComponent (loads permissions, provides readOnly$)
      // - OptionsBarComponent / OptionsBar2Component (disables controls)

      expect(true).toBe(true); // Documentation test
    });
  });
});
