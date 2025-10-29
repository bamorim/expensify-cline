# Implementation Plan

## Overview
Progressive development of a comprehensive expense management system for companies using T3 Stack with incremental database schema evolution.

This implementation plan outlines a step-by-step approach to building the core expense reimbursement system as defined in the PRD, using a progressive methodology that allows for testing and validation at each stage. The system will support multi-tenant organizations with role-based access control, policy enforcement, and approval workflows.

## Types
Progressive database schema evolution with incremental model additions across 6 development phases.

### Phase 1: Foundation Models
```typescript
// Organization Model
interface Organization {
  id: string
  name: string
  createdAt: DateTime
  updatedAt: DateTime
  createdBy: String // User ID
}

// UserOrganization Join Table
interface UserOrganization {
  id: string
  userId: string
  organizationId: string
  role: 'ADMIN' | 'MEMBER'
  joinedAt: DateTime
  invitedBy: String // User ID
}
```

### Phase 2: Expense Categories
```typescript
interface ExpenseCategory {
  id: string
  name: string
  description?: string
  organizationId: string
  createdAt: DateTime
  updatedAt: DateTime
}
```

### Phase 3: Basic Expense Model
```typescript
interface Expense {
  id: string
  date: DateTime
  amount: Decimal
  description: string
  categoryId: string
  userId: string
  organizationId: string
  status: 'SUBMITTED' | 'APPROVED' | 'REJECTED'
  createdAt: DateTime
  updatedAt: DateTime
}
```

### Phase 4: Policy Framework
```typescript
interface Policy {
  id: string
  name: string
  categoryId: string
  organizationId: string
  userId?: string // Optional for user-specific policies
  maxAmountPerPeriod: Decimal
  periodType: 'MONTHLY' | 'QUARTERLY' | 'YEARLY'
  requiresApproval: boolean
  createdAt: DateTime
  updatedAt: DateTime
}
```

### Phase 5: Enhanced Expense Model
```typescript
// Enhanced Expense with policy references
interface Expense {
  // ... existing fields
  policyId?: string
  reviewedBy?: string // User ID
  reviewedAt?: DateTime
  reviewComment?: string
}
```

### Phase 6: Audit Trail
```typescript
interface ExpenseAuditLog {
  id: string
  expenseId: string
  userId: string
  action: 'CREATED' | 'APPROVED' | 'REJECTED' | 'MODIFIED'
  previousState?: Json
  newState: Json
  createdAt: DateTime
}
```

## Files
Progressive file creation and modification across database, API, and UI layers.

### New Files to Create
- `src/server/api/routers/organization.ts` - Organization management API
- `src/server/api/routers/expense.ts` - Expense management API
- `src/server/api/routers/category.ts` - Category management API
- `src/server/api/routers/policy.ts` - Policy management API
- `src/app/dashboard/` - Main application dashboard
- `src/app/organizations/` - Organization management pages
- `src/app/expenses/` - Expense submission and management pages
- `src/components/ui/` - shadcn/ui components
- `src/lib/policy-engine.ts` - Policy resolution logic
- `docs/tasks/task-001-user-org-management.md` - Task 1 specification
- `docs/tasks/task-002-expense-categories.md` - Task 2 specification
- `docs/tasks/task-003-basic-expense-submission.md` - Task 3 specification
- `docs/tasks/task-004-policy-framework.md` - Task 4 specification
- `docs/tasks/task-005-enhanced-expense-workflow.md` - Task 5 specification
- `docs/tasks/task-006-review-polish.md` - Task 6 specification

### Existing Files to Modify
- `prisma/schema.prisma` - Incremental schema additions
- `src/server/api/root.ts` - Add new routers
- `src/app/layout.tsx` - Update metadata and navigation
- `package.json` - Add shadcn/ui dependencies

## Functions
Incremental API endpoint creation following tRPC patterns with Zod validation.

### Phase 1 Functions
- `organization.create()` - Create new organization
- `organization.getById()` - Get organization details
- `organization.getUsers()` - List organization members
- `organization.inviteUser()` - Invite user to organization
- `organization.updateRole()` - Update user role
- `organization.removeUser()` - Remove user from organization

### Phase 2 Functions
- `category.create()` - Create expense category
- `category.getById()` - Get category details
- `category.list()` - List organization categories
- `category.update()` - Update category
- `category.delete()` - Delete category

### Phase 3 Functions
- `expense.create()` - Submit new expense
- `expense.getById()` - Get expense details
- `expense.list()` - List user expenses
- `expense.update()` - Update expense (before review)

### Phase 4 Functions
- `policy.create()` - Create policy
- `policy.getById()` - Get policy details
- `policy.list()` - List applicable policies
- `policy.update()` - Update policy
- `policy.delete()` - Delete policy
- `policy.resolveApplicablePolicy()` - Policy resolution logic

### Phase 5 Functions
- `expense.approve()` - Approve expense
- `expense.reject()` - Reject expense
- `expense.listForReview()` - Get expenses pending review
- `policy.validateExpense()` - Validate expense against policy

### Phase 6 Functions
- `audit.getExpenseHistory()` - Get expense audit trail
- `policy.debug()` - Debug policy resolution

## Classes
Core business logic classes for policy engine and validation.

### PolicyEngine Class
```typescript
class PolicyEngine {
  resolveApplicablePolicy(userId: string, categoryId: string, organizationId: string): Policy | null
  validateExpense(expense: Expense, policy: Policy): ValidationResult
  calculatePeriodUsage(userId: string, policy: Policy): Decimal
}
```

### ValidationResult Class
```typescript
class ValidationResult {
  isValid: boolean
  violations: PolicyViolation[]
  requiresApproval: boolean
}
```

## Dependencies
Additional packages for UI components and enhanced functionality.

### New Dependencies
- `@radix-ui/react-*` - shadcn/ui base components
- `class-variance-authority` - Component variant management
- `clsx` - Conditional class names
- `tailwind-merge` - Tailwind class merging
- `lucide-react` - Icon library
- `@hookform/resolvers` - Form validation
- `react-hook-form` - Form management
- `date-fns` - Date utilities

### Integration Requirements
- Configure shadcn/ui with Tailwind CSS
- Set up form validation with Zod and react-hook-form
- Integrate with existing NextAuth session management
- Ensure proper error handling and loading states

## Testing
Comprehensive testing strategy for each progressive phase.

### Unit Tests
- Router procedure tests using transactional Prisma testing
- Policy engine logic tests with mocked data
- Form validation tests
- Utility function tests

### Integration Tests
- End-to-end API workflow tests
- Database transaction tests
- Authentication and authorization tests
- Multi-tenant data isolation tests

### Test Files to Create
- `src/server/api/routers/organization.test.ts`
- `src/server/api/routers/expense.test.ts`
- `src/server/api/routers/category.test.ts`
- `src/server/api/routers/policy.test.ts`
- `src/lib/policy-engine.test.ts`

## Implementation Order
Sequential development with each phase building upon the previous one.

1. **Phase 1: Foundation - User & Organization Management**
   - Database schema additions
   - Organization CRUD operations
   - User invitation system
   - Basic organization dashboard

2. **Phase 2: Expense Categories**
   - Category model and API
   - Category management UI
   - Integration with organization context

3. **Phase 3: Basic Expense Submission**
   - Minimal expense model
   - Expense submission workflow
   - Expense listing and basic UI

4. **Phase 4: Policy Framework**
   - Policy model and management
   - Policy resolution engine
   - Policy debugging tools

5. **Phase 5: Enhanced Expense Workflow**
   - Policy validation integration
   - Approval/rejection workflow
   - Enhanced expense management UI

6. **Phase 6: Review & Polish**
   - Audit trail implementation
   - UI/UX improvements
   - Performance optimization
   - Comprehensive testing

Each phase includes database migrations, API endpoints, UI components, and tests to ensure functionality before proceeding to the next phase.
