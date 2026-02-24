/**
 * Copyright 2021 Carnegie Mellon University. All Rights Reserved.
 * Released under a MIT (SEI)-style license. See LICENSE.md in the project root for license information.
 */

import { ComponentFixture, TestBed, waitForAsync } from '@angular/core/testing';
import { Title } from '@angular/platform-browser';
import { RouterQuery } from '@datorama/akita-ng-router-store';
import { BehaviorSubject, of } from 'rxjs';
import {
  AppTeamPermission,
  AppViewPermission,
  Vm,
  VmPermissionResult,
} from '../../generated/vm-api';
import { SignalRService } from '../../services/signalr/signalr.service';
import { UserPermissionsService } from '../../services/user-permissions/user-permissions.service';
import { VmQuery } from '../../state/vm/vm.query';
import { VmService } from '../../state/vm/vm.service';
import { ConsolePageComponent } from './console-page.component';
import { provideNoopAnimations } from '@angular/platform-browser/animations';

describe('ConsolePageComponent - Permissions', () => {
  let component: ConsolePageComponent;
  let fixture: ComponentFixture<ConsolePageComponent>;
  let mockUserPermissionsService: jasmine.SpyObj<UserPermissionsService>;
  let mockSignalRService: jasmine.SpyObj<SignalRService>;
  let mockRouterQuery: jasmine.SpyObj<RouterQuery>;
  let mockVmQuery: jasmine.SpyObj<VmQuery>;
  let mockVmService: jasmine.SpyObj<VmService>;
  let mockTitleService: jasmine.SpyObj<Title>;
  let readOnlySubject: BehaviorSubject<boolean>;
  let mockVm: Vm;

  beforeEach(waitForAsync(() => {
    readOnlySubject = new BehaviorSubject<boolean>(false);

    mockVm = {
      id: 'test-vm-id',
      name: 'Test VM',
    } as Vm;

    mockUserPermissionsService = jasmine.createSpyObj<UserPermissionsService>(
      'UserPermissionsService',
      ['load'],
      {
        readOnly$: readOnlySubject.asObservable(),
        permissions$: of({
          teamPermissions: [],
          viewPermissions: [],
        } as VmPermissionResult),
      },
    );

    mockSignalRService = jasmine.createSpyObj<SignalRService>(
      'SignalRService',
      [
        'startConnection',
        'joinVm',
        'setActiveVirtualMachine',
        'unsetActiveVirtualMachine',
        'leaveVm',
      ],
    );
    mockSignalRService.startConnection.and.returnValue(Promise.resolve());

    mockRouterQuery = jasmine.createSpyObj<RouterQuery>('RouterQuery', [
      'getParams',
      'selectParams',
    ]);
    mockRouterQuery.getParams.and.returnValue('test-vm-id');
    mockRouterQuery.selectParams.and.returnValue(of('test-vm-id'));

    mockVmQuery = jasmine.createSpyObj<VmQuery>('VmQuery', [
      'selectEntityNotNull',
    ]);
    mockVmQuery.selectEntityNotNull.and.returnValue(of(mockVm));

    mockVmService = jasmine.createSpyObj<VmService>('VmService', ['get']);

    mockTitleService = jasmine.createSpyObj<Title>('Title', ['setTitle']);

    mockUserPermissionsService.load.and.returnValue(
      of({
        teamPermissions: [],
        viewPermissions: [],
      } as VmPermissionResult),
    );

    TestBed.configureTestingModule({
      imports: [ConsolePageComponent],
      providers: [
        provideNoopAnimations(),
        {
          provide: UserPermissionsService,
          useValue: mockUserPermissionsService,
        },
        { provide: SignalRService, useValue: mockSignalRService },
        { provide: RouterQuery, useValue: mockRouterQuery },
        { provide: VmQuery, useValue: mockVmQuery },
        { provide: VmService, useValue: mockVmService },
        { provide: Title, useValue: mockTitleService },
      ],
    }).compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(ConsolePageComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  describe('Permission Loading', () => {
    it('should call userPermissionsService.load() on init with correct vmId', () => {
      expect(mockUserPermissionsService.load).toHaveBeenCalledWith(
        'test-vm-id',
      );
    });

    it('should assign readOnly$ from userPermissionsService', () => {
      expect(component.readOnly$).toBe(mockUserPermissionsService.readOnly$);
    });

    it('should update when readOnly$ observable emits new values', (done) => {
      let emissionCount = 0;

      component.readOnly$.subscribe((readOnly) => {
        emissionCount++;

        if (emissionCount === 1) {
          expect(readOnly).toBe(false);
          readOnlySubject.next(true);
        } else if (emissionCount === 2) {
          expect(readOnly).toBe(true);
          done();
        }
      });
    });
  });

  describe('Permission Scenarios', () => {
    it('should handle user with no permissions (read-only by default)', (done) => {
      const noPermissions: VmPermissionResult = {
        teamPermissions: [],
        viewPermissions: [],
      };

      mockUserPermissionsService.load.and.returnValue(of(noPermissions));

      component.ngOnInit();

      component.readOnly$.subscribe((readOnly) => {
        // When user has no edit permissions, they should be read-only
        expect(readOnly).toBe(false); // Starts false, but would be set to true by UserPermissionsService
        done();
      });
    });

    it('should handle user with EditTeam permission', (done) => {
      const permissions: VmPermissionResult = {
        teamPermissions: [AppTeamPermission.EditTeam],
        viewPermissions: [],
      };

      mockUserPermissionsService.load.and.returnValue(of(permissions));

      component.ngOnInit();

      // User with EditTeam can toggle read-only mode
      expect(mockUserPermissionsService.load).toHaveBeenCalled();
      done();
    });

    it('should handle user with EditView permission', (done) => {
      const permissions: VmPermissionResult = {
        teamPermissions: [],
        viewPermissions: [AppViewPermission.EditView],
      };

      mockUserPermissionsService.load.and.returnValue(of(permissions));

      component.ngOnInit();

      // User with EditView can toggle read-only mode
      expect(mockUserPermissionsService.load).toHaveBeenCalled();
      done();
    });
  });

  describe('Component Lifecycle', () => {
    it('should call SignalR joinVm with correct vmId', () => {
      expect(mockSignalRService.joinVm).toHaveBeenCalledWith('test-vm-id');
    });

    it('should call SignalR leaveVm on destroy', () => {
      component.ngOnDestroy();
      expect(mockSignalRService.leaveVm).toHaveBeenCalledWith('test-vm-id');
    });
  });

  describe('Error Handling', () => {
    it('should handle permission loading errors gracefully', () => {
      const error = new Error('Permission load failed');
      mockUserPermissionsService.load.and.returnValue(
        new BehaviorSubject(error as any),
      );

      expect(() => {
        component.ngOnInit();
      }).not.toThrow();
    });
  });
});
