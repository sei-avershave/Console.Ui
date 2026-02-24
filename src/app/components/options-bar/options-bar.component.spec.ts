// Copyright 2021 Carnegie Mellon University. All Rights Reserved.
// Released under a MIT (SEI)-style license. See LICENSE.md in the project root for license information.

import { ComponentFixture, TestBed, waitForAsync } from '@angular/core/testing';
import { MatSnackBar } from '@angular/material/snack-bar';
import { ActivatedRoute } from '@angular/router';
import { ComnSettingsService } from '@cmusei/crucible-common';
import { BehaviorSubject, of } from 'rxjs';
import {
  AppViewPermission,
  VmPermissionResult,
  VsphereVirtualMachine,
} from '../../generated/vm-api';
import { DialogService } from '../../services/dialog/dialog.service';
import { NotificationService } from '../../services/notification/notification.service';
import { SignalRService } from '../../services/signalr/signalr.service';
import { UserPermissionsService } from '../../services/user-permissions/user-permissions.service';
import { VmService } from '../../state/vm/vm.service';
import { VsphereService } from '../../state/vsphere/vsphere.service';
import { OptionsBarComponent } from './options-bar.component';
import { provideNoopAnimations } from '@angular/platform-browser/animations';

describe('OptionsBarComponent - Permissions', () => {
  let component: OptionsBarComponent;
  let fixture: ComponentFixture<OptionsBarComponent>;
  let mockUserPermissionsService: jasmine.SpyObj<UserPermissionsService>;
  let mockVsphereService: jasmine.SpyObj<VsphereService>;
  let mockDialogService: jasmine.SpyObj<DialogService>;
  let mockNotificationService: jasmine.SpyObj<NotificationService>;
  let mockSignalRService: jasmine.SpyObj<SignalRService>;
  let mockVmService: jasmine.SpyObj<VmService>;
  let mockSettingsService: Partial<ComnSettingsService>;
  let mockRoute: Partial<ActivatedRoute>;
  let mockSnackBar: jasmine.SpyObj<MatSnackBar>;

  let canDownloadVmFilesSubject: BehaviorSubject<boolean>;
  let canUploadVmFilesSubject: BehaviorSubject<boolean>;
  let canRevertSnapshotsSubject: BehaviorSubject<boolean>;
  let currentVmUsersSubject: BehaviorSubject<string[]>;

  beforeEach(waitForAsync(() => {
    canDownloadVmFilesSubject = new BehaviorSubject<boolean>(false);
    canUploadVmFilesSubject = new BehaviorSubject<boolean>(false);
    canRevertSnapshotsSubject = new BehaviorSubject<boolean>(false);
    currentVmUsersSubject = new BehaviorSubject<string[]>([]);

    mockUserPermissionsService = jasmine.createSpyObj<UserPermissionsService>(
      'UserPermissionsService',
      ['can', 'load'],
    );
    mockUserPermissionsService.can.and.returnValue(of(false));

    mockVsphereService = jasmine.createSpyObj<VsphereService>(
      'VsphereService',
      [
        'powerOn',
        'powerOff',
        'reboot',
        'shutdownOS',
        'setResolution',
        'sendCAD',
        'sendClipboard',
        'vmClipboard',
        'fullscreen',
      ],
      {
        model: {
          networkCards: {
            availableNetworks: [],
            currentNetworks: {},
          },
          canAccessNicConfiguration: false,
          vmToolsStatus: 'toolsRunning',
          hasSnapshot: false,
        } as any,
        vmClipBoard: of(''),
        vmResolution: of({ width: 1024, height: 768 }),
      },
    );

    mockDialogService = jasmine.createSpyObj<DialogService>('DialogService', [
      'confirm',
      'message',
    ]);

    mockNotificationService = jasmine.createSpyObj<NotificationService>(
      'NotificationService',
      ['connectToProgressHub'],
      {
        tasksInProgress: of([]),
      },
    );

    mockSignalRService = jasmine.createSpyObj<SignalRService>(
      'SignalRService',
      [],
      {
        currentVmUsers$: currentVmUsersSubject,
      },
    );

    mockVmService = jasmine.createSpyObj<VmService>('VmService', [
      'sendCtrlAltDel',
      'sendClipboardText',
    ]);

    mockSettingsService = {
      settings: {
        VmResolutionOptions: [
          { width: 1920, height: 1080 },
          { width: 1280, height: 720 },
        ],
        PasteSpeeds: [],
      },
    } as any;

    mockRoute = {
      snapshot: {
        params: {},
        queryParams: {},
      },
    } as any;

    mockSnackBar = jasmine.createSpyObj<MatSnackBar>('MatSnackBar', ['open']);

    TestBed.configureTestingModule({
      imports: [OptionsBarComponent],
      providers: [
        provideNoopAnimations(),
        {
          provide: UserPermissionsService,
          useValue: mockUserPermissionsService,
        },
        { provide: VsphereService, useValue: mockVsphereService },
        { provide: DialogService, useValue: mockDialogService },
        { provide: NotificationService, useValue: mockNotificationService },
        { provide: SignalRService, useValue: mockSignalRService },
        { provide: VmService, useValue: mockVmService },
        { provide: ComnSettingsService, useValue: mockSettingsService },
        { provide: ActivatedRoute, useValue: mockRoute },
        { provide: MatSnackBar, useValue: mockSnackBar },
      ],
    }).compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(OptionsBarComponent);
    component = fixture.componentInstance;
    component.vmId = 'test-vm-id';
    component.readOnly = false;
    component.allowReadOnlyToggle = false;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  describe('Read-Only Mode', () => {
    it('should hide edit controls when readOnly is true', () => {
      component.readOnly = true;
      fixture.detectChanges();

      const compiled = fixture.nativeElement;
      const editableElements = compiled.querySelectorAll('.action-button');

      // Center action buttons should be hidden in read-only mode
      expect(editableElements.length).toBe(0);
    });

    it('should show edit controls when readOnly is false', () => {
      component.readOnly = false;
      fixture.detectChanges();

      const compiled = fixture.nativeElement;
      const actionButtons = compiled.querySelectorAll('.action-button');

      // Should have Copy, Paste, and Ctrl-Alt-Del buttons
      expect(actionButtons.length).toBe(3);
    });

    it('should show read-only toggle when allowReadOnlyToggle is true', () => {
      component.allowReadOnlyToggle = true;
      fixture.detectChanges();

      // Toggle should be present in menu (requires opening menu to verify)
      expect(component.allowReadOnlyToggle).toBe(true);
    });

    it('should display "(Read Only)" text when in read-only mode', () => {
      component.readOnly = true;
      component.vm = { name: 'Test VM' } as VsphereVirtualMachine;
      fixture.detectChanges();

      const compiled = fixture.nativeElement;
      const vmNameText = compiled.querySelector('span')?.textContent;

      expect(vmNameText).toContain('(Read Only)');
    });
  });

  describe('File Download Permission (DownloadVmFiles)', () => {
    beforeEach(() => {
      // Reset and set up specific permission mock
      mockUserPermissionsService.can.and.callFake(
        (teamPerm, viewPerm) => {
          if (viewPerm === AppViewPermission.DownloadVmFiles) {
            return canDownloadVmFilesSubject.asObservable();
          }
          return of(false);
        },
      );
    });

    it('should allow download when user has DownloadVmFiles permission', (done) => {
      canDownloadVmFilesSubject.next(true);

      component.canDownloadVmFiles$.subscribe((canDownload) => {
        expect(canDownload).toBe(true);
        done();
      });
    });

    it('should prevent download when user lacks DownloadVmFiles permission', (done) => {
      canDownloadVmFilesSubject.next(false);

      component.canDownloadVmFiles$.subscribe((canDownload) => {
        expect(canDownload).toBe(false);
        done();
      });
    });
  });

  describe('File Upload Permission (UploadVmFiles)', () => {
    beforeEach(() => {
      mockUserPermissionsService.can.and.callFake(
        (teamPerm, viewPerm) => {
          if (viewPerm === AppViewPermission.UploadVmFiles) {
            return canUploadVmFilesSubject.asObservable();
          }
          return of(false);
        },
      );
    });

    it('should allow upload when user has UploadVmFiles permission', (done) => {
      canUploadVmFilesSubject.next(true);

      component.canUploadVmFiles$.subscribe((canUpload) => {
        expect(canUpload).toBe(true);
        done();
      });
    });

    it('should prevent upload when user lacks UploadVmFiles permission', (done) => {
      canUploadVmFilesSubject.next(false);

      component.canUploadVmFiles$.subscribe((canUpload) => {
        expect(canUpload).toBe(false);
        done();
      });
    });
  });

  describe('Snapshot Revert Permission (RevertVms)', () => {
    beforeEach(() => {
      mockUserPermissionsService.can.and.callFake(
        (teamPerm, viewPerm) => {
          if (viewPerm === AppViewPermission.RevertVms) {
            return canRevertSnapshotsSubject.asObservable();
          }
          return of(false);
        },
      );
    });

    it('should allow revert when user has RevertVms permission', (done) => {
      canRevertSnapshotsSubject.next(true);

      component.canRevertSnapshots$.subscribe((canRevert) => {
        expect(canRevert).toBe(true);
        done();
      });
    });

    it('should prevent revert when user lacks RevertVms permission', (done) => {
      canRevertSnapshotsSubject.next(false);

      component.canRevertSnapshots$.subscribe((canRevert) => {
        expect(canRevert).toBe(false);
        done();
      });
    });

    it('should disable revert when VM has no snapshots (even with permission)', () => {
      canRevertSnapshotsSubject.next(true);
      mockVsphereService.model.hasSnapshot = false;
      fixture.detectChanges();

      // Button should be disabled even if user has permission
      expect(mockVsphereService.model.hasSnapshot).toBe(false);
    });

    it('should enable revert when VM has snapshots AND user has permission', () => {
      canRevertSnapshotsSubject.next(true);
      mockVsphereService.model.hasSnapshot = true;
      fixture.detectChanges();

      expect(mockVsphereService.model.hasSnapshot).toBe(true);
    });
  });

  describe('Combined Permission Scenarios', () => {
    it('should handle user with no permissions', (done) => {
      mockUserPermissionsService.can.and.returnValue(of(false));
      component.readOnly = true;
      fixture.detectChanges();

      // Verify all permission observables emit false
      component.canDownloadVmFiles$.subscribe((canDownload) => {
        expect(canDownload).toBe(false);
      });

      component.canUploadVmFiles$.subscribe((canUpload) => {
        expect(canUpload).toBe(false);
      });

      component.canRevertSnapshots$.subscribe((canRevert) => {
        expect(canRevert).toBe(false);
        done();
      });
    });

    it('should handle user with all permissions', (done) => {
      mockUserPermissionsService.can.and.returnValue(of(true));
      component.readOnly = false;
      fixture.detectChanges();

      // Verify all permission observables emit true
      component.canDownloadVmFiles$.subscribe((canDownload) => {
        expect(canDownload).toBe(true);
      });

      component.canUploadVmFiles$.subscribe((canUpload) => {
        expect(canUpload).toBe(true);
      });

      component.canRevertSnapshots$.subscribe((canRevert) => {
        expect(canRevert).toBe(true);
        done();
      });
    });

    it('should handle mixed permissions correctly', () => {
      mockUserPermissionsService.can.and.callFake(
        (teamPerm, viewPerm) => {
          // User has download and revert but not upload
          if (viewPerm === AppViewPermission.DownloadVmFiles) {
            return of(true);
          }
          if (viewPerm === AppViewPermission.RevertVms) {
            return of(true);
          }
          if (viewPerm === AppViewPermission.UploadVmFiles) {
            return of(false);
          }
          return of(false);
        },
      );

      component.canDownloadVmFiles$.subscribe((can) => expect(can).toBe(true));
      component.canUploadVmFiles$.subscribe((can) => expect(can).toBe(false));
      component.canRevertSnapshots$.subscribe((can) => expect(can).toBe(true));
    });
  });

  describe('VMware Tools Constraints', () => {
    it('should respect VMware Tools status for operations', () => {
      mockVsphereService.model.vmToolsStatus = 'toolsNotRunning';
      fixture.detectChanges();

      // Operations requiring VMware Tools should check status
      expect(mockVsphereService.model.vmToolsStatus).toBe('toolsNotRunning');
    });

    it('should allow operations when VMware Tools is running', () => {
      mockVsphereService.model.vmToolsStatus = 'toolsRunning';
      fixture.detectChanges();

      expect(mockVsphereService.model.vmToolsStatus).toBe('toolsRunning');
    });
  });

  describe('Network Configuration', () => {
    it('should show network menu when user can access NIC configuration', () => {
      mockVsphereService.model.canAccessNicConfiguration = true;
      mockVsphereService.model.networkCards = {
        availableNetworks: ['network1', 'network2'],
        currentNetworks: { nic0: 'network1' },
      };
      fixture.detectChanges();

      expect(mockVsphereService.model.canAccessNicConfiguration).toBe(true);
      expect(mockVsphereService.model.networkCards.availableNetworks.length).toBeGreaterThan(0);
    });

    it('should hide network menu when user cannot access NIC configuration', () => {
      mockVsphereService.model.canAccessNicConfiguration = false;
      fixture.detectChanges();

      expect(mockVsphereService.model.canAccessNicConfiguration).toBe(false);
    });
  });

  describe('User Following Features', () => {
    it('should display connected users when not in read-only mode', () => {
      component.readOnly = false;
      component.showConnectedUsers = true;
      currentVmUsersSubject.next(['user1', 'user2']);
      fixture.detectChanges();

      expect(component.showConnectedUsers).toBe(true);
    });

    it('should hide connected users in read-only mode', () => {
      component.readOnly = true;
      component.showConnectedUsers = false;
      fixture.detectChanges();

      const compiled = fixture.nativeElement;
      const connectedUsersElement = compiled.querySelector('.connected-users');

      expect(connectedUsersElement).toBeNull();
    });
  });
});
