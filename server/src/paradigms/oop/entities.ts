/**
 * OBJECT-ORIENTED PROGRAMMING (OOP) PARADIGM — StaySphere Domain Model
 *
 * Demonstrates:
 * 1. Abstraction: Abstract base classes `BaseUser` and `HostelResource` define contracts.
 * 2. Encapsulation: Private/protected state (`#passwordVerified`, `_status`, `_entries`) exposed through controlled getters/methods.
 * 3. Inheritance: `StudentEntity`, `AdminEntity`, `StaffEntity` extend `BaseUser`; `FacilityEntity`, `WashingMachineEntity` extend `HostelResource`.
 * 4. Polymorphism: `getDashboardRoute()`, `getPermissions()`, and `describeAvailability()` resolve differently by concrete subclass.
 */

export type UserRole = 'STUDENT' | 'ADMIN' | 'STAFF';

export abstract class BaseUser {
  protected readonly _id: string;
  protected readonly _email: string;
  protected _fullName: string;
  protected readonly _role: UserRole;

  constructor(id: string, email: string, fullName: string, role: UserRole) {
    this._id = id;
    this._email = email;
    this._fullName = fullName;
    this._role = role;
  }

  get id(): string {
    return this._id;
  }

  get email(): string {
    return this._email;
  }

  get fullName(): string {
    return this._fullName;
  }

  get role(): UserRole {
    return this._role;
  }

  public canAccessAdminConsole(): boolean {
    return this._role === 'ADMIN';
  }

  // Polymorphic contracts implemented by subclasses
  public abstract getDashboardRoute(): string;
  public abstract getPermissions(): string[];
  public abstract getDisplayBadge(): string;
}

export class StudentEntity extends BaseUser {
  private readonly _studentCode: string;
  private readonly _roomLabel: string;

  constructor(id: string, email: string, fullName: string, studentCode: string, roomLabel = 'Unassigned') {
    super(id, email, fullName, 'STUDENT');
    this._studentCode = studentCode;
    this._roomLabel = roomLabel;
  }

  get studentCode(): string {
    return this._studentCode;
  }

  get roomLabel(): string {
    return this._roomLabel;
  }

  public override getDashboardRoute(): string {
    return '/student/dashboard';
  }

  public override getPermissions(): string[] {
    return [
      'queue:join',
      'facility:book',
      'complaint:create',
      'mess:attend',
      'marketplace:trade',
      'community:participate',
    ];
  }

  public override getDisplayBadge(): string {
    return `Resident · ${this._roomLabel}`;
  }
}

export class AdminEntity extends BaseUser {
  private readonly _title: string;

  constructor(id: string, email: string, fullName: string, title = 'Hostel Administrator') {
    super(id, email, fullName, 'ADMIN');
    this._title = title;
  }

  public override getDashboardRoute(): string {
    return '/admin/dashboard';
  }

  public override getPermissions(): string[] {
    return [
      'admin:analytics',
      'admin:users',
      'admin:facilities',
      'admin:queues',
      'admin:complaints',
      'admin:parcels',
      'admin:utilities',
      'admin:audit',
      'admin:emergency',
    ];
  }

  public override getDisplayBadge(): string {
    return this._title;
  }
}

export class StaffEntity extends BaseUser {
  private readonly _specialty: string;

  constructor(id: string, email: string, fullName: string, specialty: string) {
    super(id, email, fullName, 'STAFF');
    this._specialty = specialty;
  }

  public override getDashboardRoute(): string {
    return '/staff/dashboard';
  }

  public override getPermissions(): string[] {
    return ['staff:complaints:view', 'staff:complaints:update', 'staff:parcels:update'];
  }

  public override getDisplayBadge(): string {
    return `Staff · ${this._specialty}`;
  }
}

export function createUserEntity(record: {
  id: string;
  email: string;
  fullName: string;
  role: string;
  studentCode?: string;
  roomLabel?: string;
  adminTitle?: string;
  specialty?: string;
}): BaseUser {
  if (record.role === 'ADMIN') {
    return new AdminEntity(record.id, record.email, record.fullName, record.adminTitle);
  }
  if (record.role === 'STAFF') {
    return new StaffEntity(record.id, record.email, record.fullName, record.specialty ?? 'GENERAL');
  }
  return new StudentEntity(
    record.id,
    record.email,
    record.fullName,
    record.studentCode ?? 'STU-NEW',
    record.roomLabel ?? 'Unassigned',
  );
}

export abstract class HostelResource {
  protected readonly _id: string;
  protected readonly _name: string;
  protected _status: string;

  constructor(id: string, name: string, status: string) {
    this._id = id;
    this._name = name;
    this._status = status;
  }

  get id(): string {
    return this._id;
  }

  get name(): string {
    return this._name;
  }

  get status(): string {
    return this._status;
  }

  public abstract isOperational(): boolean;
  public abstract describeAvailability(): string;
}

export class FacilityEntity extends HostelResource {
  constructor(
    id: string,
    name: string,
    status: string,
    private readonly openHour: number,
    private readonly closeHour: number,
    private readonly capacity: number,
  ) {
    super(id, name, status);
  }

  public isWithinOperatingHours(startHour: number, endHour: number): boolean {
    return startHour >= this.openHour && endHour <= this.closeHour && endHour > startHour;
  }

  public override isOperational(): boolean {
    return this._status === 'AVAILABLE';
  }

  public override describeAvailability(): string {
    return this.isOperational()
      ? `Open ${this.openHour}:00–${this.closeHour}:00 (Cap ${this.capacity})`
      : `Unavailable (${this._status})`;
  }
}

export class WashingMachineEntity extends HostelResource {
  constructor(
    id: string,
    name: string,
    status: string,
    private readonly cycleMinutes: number,
    private readonly activeQueueCount: number,
  ) {
    super(id, name, status);
  }

  public override isOperational(): boolean {
    return this._status === 'AVAILABLE' || this._status === 'IN_USE';
  }

  public override describeAvailability(): string {
    if (!this.isOperational()) return `Offline (${this._status})`;
    if (this._status === 'AVAILABLE' && this.activeQueueCount === 0) return 'Idle · Ready now';
    return `${this.activeQueueCount} in queue · ~${this.cycleMinutes}m cycle`;
  }
}

export class BookingEntity {
  constructor(
    public readonly facilityId: string,
    public readonly userId: string,
    public readonly date: string,
    public readonly startHour: number,
    public readonly endHour: number,
    public readonly status: string,
  ) {}

  public overlaps(otherStart: number, otherEnd: number): boolean {
    return this.status !== 'CANCELLED' && this.startHour < otherEnd && otherStart < this.endHour;
  }
}

export class QueueManager<T extends { id: string; userId: string; position: number; status: string }> {
  private readonly items: T[];

  constructor(entries: T[]) {
    this.items = [...entries].sort((a, b) => a.position - b.position);
  }

  public hasActiveEntry(userId: string): boolean {
    return this.items.some((e) => e.userId === userId && (e.status === 'WAITING' || e.status === 'ACTIVE'));
  }

  public nextPosition(): number {
    const active = this.items.filter((e) => e.status === 'WAITING' || e.status === 'ACTIVE');
    return active.length + 1;
  }

  public peekNextWaiting(): T | undefined {
    return this.items.find((e) => e.status === 'WAITING');
  }
}

export class ComplaintEntity {
  private static readonly VALID_TRANSITIONS: Record<string, string[]> = {
    OPEN: ['ASSIGNED', 'IN_PROGRESS', 'RESOLVED', 'ESCALATED'],
    ASSIGNED: ['IN_PROGRESS', 'RESOLVED', 'ESCALATED'],
    IN_PROGRESS: ['RESOLVED', 'ESCALATED'],
    ESCALATED: ['ASSIGNED', 'IN_PROGRESS', 'RESOLVED'],
    RESOLVED: [],
  };

  constructor(
    public readonly id: string,
    private _status: string,
    public readonly slaDueAt: Date,
  ) {}

  get status(): string {
    return this._status;
  }

  public canTransitionTo(nextStatus: string): boolean {
    if (this._status === nextStatus) return true;
    return (ComplaintEntity.VALID_TRANSITIONS[this._status] ?? []).includes(nextStatus);
  }

  public isOverdue(now: Date = new Date()): boolean {
    return this._status !== 'RESOLVED' && now.getTime() > this.slaDueAt.getTime();
  }
}

export class NotificationEntity {
  constructor(
    public readonly userId: string,
    public readonly title: string,
    public readonly message: string,
    public readonly category: string,
    public readonly link: string,
  ) {}

  public toRecord() {
    return {
      userId: this.userId,
      title: this.title,
      message: this.message,
      category: this.category,
      link: this.link,
    };
  }
}
