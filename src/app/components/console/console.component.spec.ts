// Copyright 2021 Carnegie Mellon University. All Rights Reserved.
// Released under a MIT (SEI)-style license. See LICENSE.md in the project root for license information.

import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { of } from 'rxjs';
import { Vm, VmType } from '../../generated/vm-api';
import { VmService } from '../../state/vm/vm.service';
import { VsphereQuery } from '../../state/vsphere/vsphere.query';
import { ConsoleComponent } from './console.component';

describe('ConsoleComponent - Permission Propagation', () => {
  let component: ConsoleComponent;
  let fixture: ComponentFixture<ConsoleComponent>;
  let mockVmService: jasmine.SpyObj<VmService>;
  let mockVsphereQuery: jasmine.SpyObj<VsphereQuery>;

  beforeEach(async () => {
    mockVmService = jasmine.createSpyObj<VmService>('VmService', ['get']);
    mockVsphereQuery = jasmine.createSpyObj<VsphereQuery>('VsphereQuery', [
      'selectEntity',
    ]);

    const mockVm: Vm = {
      id: 'test-vm-id',
      name: 'Test VM',
      type: VmType.Vsphere,
    } as Vm;

    mockVmService.get.and.returnValue(of(mockVm));
    mockVsphereQuery.selectEntity.and.returnValue(of(null));

    await TestBed.configureTestingModule({
      imports: [ConsoleComponent],
      providers: [
        provideNoopAnimations(),
        { provide: VmService, useValue: mockVmService },
        { provide: VsphereQuery, useValue: mockVsphereQuery },
      ],
    }).compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(ConsoleComponent);
    component = fixture.componentInstance;
    component.vmId = 'test-vm-id';
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  describe('ReadOnly Input Propagation', () => {
    it('should accept readOnly input', () => {
      component.readOnly = true;
      fixture.detectChanges();

      expect(component.readOnly).toBe(true);
    });

    it('should accept allowReadOnlyToggle input', () => {
      component.allowReadOnlyToggle = true;
      fixture.detectChanges();

      expect(component.allowReadOnlyToggle).toBe(true);
    });

    it('should default readOnly to false if not provided', () => {
      fixture.detectChanges();

      // Check default value (component may initialize with undefined)
      expect(component.readOnly).toBeFalsy();
    });
  });

  describe('VM ID Handling', () => {
    it('should call vmService.get() when vmId is set', () => {
      component.vmId = 'new-vm-id';

      expect(mockVmService.get).toHaveBeenCalledWith('new-vm-id');
      expect(mockVsphereQuery.selectEntity).toHaveBeenCalledWith('new-vm-id');
    });

    it('should update observables when vmId changes', () => {
      const vmId1 = 'vm-1';
      const vmId2 = 'vm-2';

      component.vmId = vmId1;
      expect(mockVmService.get).toHaveBeenCalledWith(vmId1);

      component.vmId = vmId2;
      expect(mockVmService.get).toHaveBeenCalledWith(vmId2);
    });
  });

  describe('Console Type Handling', () => {
    it('should provide VmType enum to template', () => {
      expect(component.vmType).toBeDefined();
      expect(component.vmType.Vsphere).toBeDefined();
      expect(component.vmType.Proxmox).toBeDefined();
    });
  });

  describe('Permission Flow Integration', () => {
    it('should be ready to pass readOnly to child components', () => {
      component.readOnly = true;
      component.vmId = 'test-vm-id';
      fixture.detectChanges();

      // Component should have all necessary data to pass to children
      expect(component.readOnly).toBe(true);
      expect(component.vmId).toBe('test-vm-id');
      expect(component.virtualMachine$).toBeDefined();
    });

    it('should handle read-only mode changes dynamically', () => {
      component.vmId = 'test-vm-id';
      component.readOnly = false;
      fixture.detectChanges();

      expect(component.readOnly).toBe(false);

      component.readOnly = true;
      fixture.detectChanges();

      expect(component.readOnly).toBe(true);
    });
  });
});
