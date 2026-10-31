// EN: Verifies that self-service endpoints derive ownership from the authenticated principal rather than client-provided identifiers.
// UK: Перевіряє, що endpoints самообслуговування визначають власника з автентифікованого користувача, а не з переданих клієнтом ідентифікаторів.

import { Test, TestingModule } from '@nestjs/testing';
import type { Request } from 'express';
import { CreateBodyMetricDto } from './dto/body-metrics.dto';
import { UsersController } from './users.controller';
import { UsersService } from './users.service';

describe('UsersController body metrics', () => {
  let controller: UsersController;
  const usersService = {
    createBodyMetric: jest.fn(),
    deleteOwnAccount: jest.fn(),
    getBodyMetrics: jest.fn(),
    touchPresence: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [UsersController],
      providers: [{ provide: UsersService, useValue: usersService }],
    }).compile();
    controller = module.get(UsersController);
    jest.clearAllMocks();
  });

  it('derives self-deletion ownership from the authenticated user', async () => {
    const request = { user: { id: 42 } } as unknown as Request;
    const dto = { email: 'user@example.com', confirmed: true as const };
    usersService.deleteOwnAccount.mockResolvedValue({ deleted: true });

    await expect(controller.deleteMe(request, dto)).resolves.toEqual({
      deleted: true,
    });
    expect(usersService.deleteOwnAccount).toHaveBeenCalledWith(42, dto);
  });

  it('passes only the authenticated user id to body-metric operations', async () => {
    const request = { user: { id: 42 } } as unknown as Request;
    const createDto = { weight: 74 } as CreateBodyMetricDto;
    const listDto = {
      from: '2026-08-20T00:00:00.000Z',
      to: '2026-08-28T23:59:59.999Z',
    };
    usersService.createBodyMetric.mockResolvedValue({ id: 1 });
    usersService.getBodyMetrics.mockResolvedValue({ metrics: {} });

    await expect(
      controller.createBodyMetric(request, createDto),
    ).resolves.toEqual({ id: 1 });
    await expect(controller.getBodyMetrics(request, listDto)).resolves.toEqual({
      metrics: {},
    });
    expect(usersService.createBodyMetric).toHaveBeenCalledWith(42, createDto);
    expect(usersService.getBodyMetrics).toHaveBeenCalledWith(42, listDto);
  });

  it('uses the authenticated user when registering an installation', async () => {
    const request = { user: { id: 42 } } as unknown as Request;
    const dto = {
      installationId: '328f90c4-7fa6-46d6-8cb6-1ba743b3c1a2',
      platform: 'android' as const,
    };
    await controller.updatePresence(request, dto);
    expect(usersService.touchPresence).toHaveBeenCalledWith(42, dto);
  });
});
