/*
Copyright 2021 Carnegie Mellon University. All Rights Reserved.
 Released under a MIT (SEI)-style license. See LICENSE.md in the project root for license information.
*/

import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { Vm, VmType } from '../../generated/vm-api';
import { VmService } from '../../state/vm/vm.service';
import { OptionsBar2Component } from './options-bar2.component';

describe('OptionsBar2Component - Permissions', () => {
  let component: OptionsBar2Component;
  let fixture: ComponentFixture<OptionsBar2Component>;
  let mockVmService: jasmine.SpyObj<VmService>;

  beforeEach(async () => {
    mockVmService = jasmine.createSpyObj<VmService>('VmService', [
      'sendCtrlAltDel',
      'sendClipboardText',
    ]);

    await TestBed.configureTestingModule({
      imports: [OptionsBar2Component],
      providers: [
        provideNoopAnimations(),
        { provide: VmService, useValue: mockVmService },
      ],
    }).compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(OptionsBar2Component);
    component = fixture.componentInstance;
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  describe('Clipboard Permission - vSphere VMs', () => {
    it('should enable clipboard for vSphere VMs when not read-only', () => {
      component.vm = { id: 'test-vm', type: VmType.Vsphere } as Vm;
      component.readOnly = false;
      fixture.detectChanges();

      expect(component.clipboardEnabled).toBe(true);
    });

    it('should disable clipboard for vSphere VMs when read-only', () => {
      component.vm = { id: 'test-vm', type: VmType.Vsphere } as Vm;
      component.readOnly = true;
      fixture.detectChanges();

      expect(component.clipboardEnabled).toBe(false);
    });
  });

  describe('Clipboard Permission - Non-vSphere VMs', () => {
    it('should disable clipboard for Proxmox VMs (non-vSphere)', () => {
      component.vm = { id: 'test-vm', type: VmType.Proxmox } as Vm;
      component.readOnly = false;
      fixture.detectChanges();

      expect(component.clipboardEnabled).toBe(false);
    });

    it('should disable clipboard when VM type is not vSphere', () => {
      component.vm = { id: 'test-vm', type: 'other' as VmType } as Vm;
      component.readOnly = false;
      fixture.detectChanges();

      expect(component.clipboardEnabled).toBe(false);
    });
  });

  describe('Null/Undefined VM', () => {
    it('should disable clipboard when VM is null', () => {
      component.vm = null;
      component.readOnly = false;
      fixture.detectChanges();

      expect(component.clipboardEnabled).toBe(false);
    });

    it('should disable clipboard when VM is undefined', () => {
      component.vm = undefined;
      component.readOnly = false;
      fixture.detectChanges();

      expect(component.clipboardEnabled).toBe(false);
    });
  });

  describe('Keyboard Operations', () => {
    beforeEach(() => {
      component.vm = { id: 'test-vm', type: VmType.Vsphere } as Vm;
      fixture.detectChanges();
    });

    it('should call vmService.sendCtrlAltDel when ctrlAltDel is invoked', () => {
      component.ctrlAltDel();

      expect(mockVmService.sendCtrlAltDel).toHaveBeenCalledWith('test-vm');
    });

    it('should call vmService.sendClipboardText when sendClipboardText is invoked', () => {
      component.sendClipboardText();

      expect(mockVmService.sendClipboardText).toHaveBeenCalledWith('test-vm');
    });
  });

  describe('Read-Only Mode Integration', () => {
    it('should respect read-only mode for vSphere VMs', () => {
      const vm = { id: 'test-vm', type: VmType.Vsphere } as Vm;

      // Test writable mode
      component.vm = vm;
      component.readOnly = false;
      expect(component.clipboardEnabled).toBe(true);

      // Test read-only mode
      component.readOnly = true;
      expect(component.clipboardEnabled).toBe(false);
    });

    it('should always disable clipboard for non-vSphere VMs regardless of read-only mode', () => {
      const vm = { id: 'test-vm', type: VmType.Proxmox } as Vm;

      // Test writable mode
      component.vm = vm;
      component.readOnly = false;
      expect(component.clipboardEnabled).toBe(false);

      // Test read-only mode
      component.readOnly = true;
      expect(component.clipboardEnabled).toBe(false);
    });
  });

  describe('Edge Cases', () => {
    it('should handle VM type changes correctly', () => {
      component.vm = { id: 'test-vm', type: VmType.Vsphere } as Vm;
      component.readOnly = false;
      fixture.detectChanges();

      expect(component.clipboardEnabled).toBe(true);

      // Change to Proxmox
      component.vm = { id: 'test-vm', type: VmType.Proxmox } as Vm;
      expect(component.clipboardEnabled).toBe(false);
    });

    it('should handle read-only toggle correctly', () => {
      component.vm = { id: 'test-vm', type: VmType.Vsphere } as Vm;

      component.readOnly = false;
      expect(component.clipboardEnabled).toBe(true);

      component.readOnly = true;
      expect(component.clipboardEnabled).toBe(false);

      component.readOnly = false;
      expect(component.clipboardEnabled).toBe(true);
    });
  });
});
