// Copyright 2021 Carnegie Mellon University. All Rights Reserved.
// Released under a MIT (SEI)-style license. See LICENSE.md in the project root for license information.

import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, ParamMap, convertToParamMap } from '@angular/router';
import { BehaviorSubject, of } from 'rxjs';
import { take } from 'rxjs/operators';
import {
  AppTeamPermission,
  AppViewPermission,
  VmPermissionResult,
  VmsService,
} from '../../generated/vm-api';
import { UserPermissionsService } from './user-permissions.service';

describe('UserPermissionsService', () => {
  let service: UserPermissionsService;
  let mockVmsService: jasmine.SpyObj<VmsService>;
  let queryParamMapSubject: BehaviorSubject<ParamMap>;

  beforeEach(() => {
    queryParamMapSubject = new BehaviorSubject<ParamMap>(convertToParamMap({}));

    mockVmsService = jasmine.createSpyObj<VmsService>('VmsService', [
      'getVmPermissions',
    ]);

    TestBed.configureTestingModule({
      providers: [
        UserPermissionsService,
        { provide: VmsService, useValue: mockVmsService },
        {
          provide: ActivatedRoute,
          useValue: {
            queryParamMap: queryParamMapSubject.asObservable(),
          },
        },
      ],
    });

    service = TestBed.inject(UserPermissionsService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  describe('load()', () => {
    it('should fetch permissions from API and update permissions$ observable', (done) => {
      const mockPermissions: VmPermissionResult = {
        teamPermissions: [AppTeamPermission.ViewTeam],
        viewPermissions: [AppViewPermission.ViewView],
      };

      mockVmsService.getVmPermissions.and.returnValue(
        of(mockPermissions) as any,
      );

      service.load('test-vm-id').subscribe(() => {
        service.permissions$.pipe(take(1)).subscribe((permissions) => {
          expect(permissions).toEqual(mockPermissions);
          expect(mockVmsService.getVmPermissions).toHaveBeenCalledWith(
            'test-vm-id',
          );
          done();
        });
      });
    });

    it('should set readOnlyToggleable to false when user lacks both EditTeam and EditView', (done) => {
      const mockPermissions: VmPermissionResult = {
        teamPermissions: [AppTeamPermission.ViewTeam],
        viewPermissions: [AppViewPermission.ViewView],
      };

      mockVmsService.getVmPermissions.and.returnValue(
        of(mockPermissions) as any,
      );

      service.load('test-vm-id').subscribe(() => {
        service.readOnlyToggleable$.pipe(take(1)).subscribe((toggleable) => {
          expect(toggleable).toBe(false);
          done();
        });
      });
    });

    it('should set readOnlyToggleable to true when user has EditTeam', (done) => {
      const mockPermissions: VmPermissionResult = {
        teamPermissions: [AppTeamPermission.EditTeam],
        viewPermissions: [],
      };

      mockVmsService.getVmPermissions.and.returnValue(
        of(mockPermissions) as any,
      );

      service.load('test-vm-id').subscribe(() => {
        service.readOnlyToggleable$.pipe(take(1)).subscribe((toggleable) => {
          expect(toggleable).toBe(true);
          done();
        });
      });
    });

    it('should set readOnlyToggleable to true when user has EditView', (done) => {
      const mockPermissions: VmPermissionResult = {
        teamPermissions: [],
        viewPermissions: [AppViewPermission.EditView],
      };

      mockVmsService.getVmPermissions.and.returnValue(
        of(mockPermissions) as any,
      );

      service.load('test-vm-id').subscribe(() => {
        service.readOnlyToggleable$.pipe(take(1)).subscribe((toggleable) => {
          expect(toggleable).toBe(true);
          done();
        });
      });
    });

    it('should set readOnlyToggleable to true when user has both EditTeam and EditView', (done) => {
      const mockPermissions: VmPermissionResult = {
        teamPermissions: [AppTeamPermission.EditTeam],
        viewPermissions: [AppViewPermission.EditView],
      };

      mockVmsService.getVmPermissions.and.returnValue(
        of(mockPermissions) as any,
      );

      service.load('test-vm-id').subscribe(() => {
        service.readOnlyToggleable$.pipe(take(1)).subscribe((toggleable) => {
          expect(toggleable).toBe(true);
          done();
        });
      });
    });
  });

  describe('can()', () => {
    beforeEach(() => {
      const mockPermissions: VmPermissionResult = {
        teamPermissions: [
          AppTeamPermission.EditTeam,
          AppTeamPermission.UploadTeamIsos,
        ],
        viewPermissions: [
          AppViewPermission.EditView,
          AppViewPermission.UploadVmFiles,
        ],
      };

      mockVmsService.getVmPermissions.and.returnValue(
        of(mockPermissions) as any,
      );
      service.load('test-vm-id').subscribe();
    });

    it('should return true when user has team permission', (done) => {
      service
        .can(AppTeamPermission.EditTeam)
        .pipe(take(1))
        .subscribe((result) => {
          expect(result).toBe(true);
          done();
        });
    });

    it('should return true when user has view permission', (done) => {
      service
        .can(null, AppViewPermission.EditView)
        .pipe(take(1))
        .subscribe((result) => {
          expect(result).toBe(true);
          done();
        });
    });

    it('should return true when user has either team OR view permission', (done) => {
      service
        .can(AppTeamPermission.EditTeam, AppViewPermission.DownloadVmFiles)
        .pipe(take(1))
        .subscribe((result) => {
          expect(result).toBe(true);
          done();
        });
    });

    it('should return false when user has neither permission', (done) => {
      service
        .can(AppTeamPermission.ViewTeam, AppViewPermission.ViewView)
        .pipe(take(1))
        .subscribe((result) => {
          expect(result).toBe(false);
          done();
        });
    });

    it('should return false when checking for null permissions', (done) => {
      service
        .can(null, null)
        .pipe(take(1))
        .subscribe((result) => {
          expect(result).toBe(false);
          done();
        });
    });
  });

  describe('readOnly$', () => {
    it('should be true when not toggleable (regardless of query param)', (done) => {
      const mockPermissions: VmPermissionResult = {
        teamPermissions: [],
        viewPermissions: [],
      };

      mockVmsService.getVmPermissions.and.returnValue(
        of(mockPermissions) as any,
      );

      service.load('test-vm-id').subscribe(() => {
        queryParamMapSubject.next(convertToParamMap({ readOnly: 'false' }));

        service.readOnly$.pipe(take(1)).subscribe((readOnly) => {
          expect(readOnly).toBe(true);
          done();
        });
      });
    });

    it('should respect ?readOnly=true query param when toggleable', (done) => {
      const mockPermissions: VmPermissionResult = {
        teamPermissions: [AppTeamPermission.EditTeam],
        viewPermissions: [],
      };

      mockVmsService.getVmPermissions.and.returnValue(
        of(mockPermissions) as any,
      );

      service.load('test-vm-id').subscribe(() => {
        queryParamMapSubject.next(convertToParamMap({ readOnly: 'true' }));

        service.readOnly$.pipe(take(1)).subscribe((readOnly) => {
          expect(readOnly).toBe(true);
          done();
        });
      });
    });

    it('should respect ?readOnly=false query param when toggleable', (done) => {
      const mockPermissions: VmPermissionResult = {
        teamPermissions: [AppTeamPermission.EditTeam],
        viewPermissions: [],
      };

      mockVmsService.getVmPermissions.and.returnValue(
        of(mockPermissions) as any,
      );

      service.load('test-vm-id').subscribe(() => {
        queryParamMapSubject.next(convertToParamMap({ readOnly: 'false' }));

        service.readOnly$.pipe(take(1)).subscribe((readOnly) => {
          expect(readOnly).toBe(false);
          done();
        });
      });
    });

    it('should default to false when toggleable and no query param', (done) => {
      const mockPermissions: VmPermissionResult = {
        teamPermissions: [AppTeamPermission.EditTeam],
        viewPermissions: [],
      };

      mockVmsService.getVmPermissions.and.returnValue(
        of(mockPermissions) as any,
      );

      service.load('test-vm-id').subscribe(() => {
        queryParamMapSubject.next(convertToParamMap({}));

        service.readOnly$.pipe(take(1)).subscribe((readOnly) => {
          expect(readOnly).toBe(false);
          done();
        });
      });
    });

    it('should handle case-insensitive query param values', (done) => {
      const mockPermissions: VmPermissionResult = {
        teamPermissions: [AppTeamPermission.EditTeam],
        viewPermissions: [],
      };

      mockVmsService.getVmPermissions.and.returnValue(
        of(mockPermissions) as any,
      );

      service.load('test-vm-id').subscribe(() => {
        queryParamMapSubject.next(convertToParamMap({ readOnly: 'TRUE' }));

        service.readOnly$.pipe(take(1)).subscribe((readOnly) => {
          expect(readOnly).toBe(true);
          done();
        });
      });
    });
  });
});
