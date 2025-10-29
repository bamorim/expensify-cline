# Task Template

## Meta Information

- **Task ID**: `TASK-003`
- **Title**: Basic Expense Submission
- **Status**: `Not Started`
- **Priority**: `P1`
- **Created**: October 29, 2025
- **Updated**: October 29, 2025
- **Estimated Effort**: 8 hours
- **Actual Effort**: [Hours/Days]

## Related Documents

- **PRD**: [docs/product/prd-main.md](../product/prd-main.md) (FR6: Expense Submission)
- **Implementation Plan**: [implementation_plan.md](../../implementation_plan.md)
- **Dependencies**: TASK-001 (User & Organization Management), TASK-002 (Expense Categories)

## Description

Implement the core expense submission workflow that allows users to submit expense reimbursement requests with date, amount, category, and description. This is a minimal implementation focused on the basic submission and listing functionality without policy validation or approval workflows (those will be added in later tasks). This feature enables users to start tracking expenses while we build the more advanced policy and approval systems.

## Acceptance Criteria

- [ ] Users can submit expenses with date, amount, category, and description
- [ ] Expense amounts support decimal values with proper validation
- [ ] Users can select from organization's expense categories
- [ ] Expenses are automatically assigned SUBMITTED status
- [ ] Users can view their submitted expenses in a list
- [ ] Expense list includes sorting by date and amount
- [ ] Users can edit expenses before they are reviewed
- [ ] All expense operations are organization-scoped
- [ ] Proper validation for required fields and data formats
- [ ] Clean, responsive expense submission form

## TODOs

### Database Schema
- [ ] Add Expense model to Prisma schema with minimal fields
- [ ] Create and run database migration
- [ ] Add proper indexes for user and organization queries
- [ ] Add foreign key constraints for categories and organizations

### API Development
- [ ] Create expense router with CRUD operations
- [ ] Implement expense.create procedure with validation
- [ ] Implement expense.getById procedure
- [ ] Implement expense.list procedure for user
- [ ] Implement expense.update procedure (before review only)
- [ ] Implement expense.delete procedure (before review only)
- [ ] Add expense router to main tRPC router
- [ ] Create comprehensive tests for all expense procedures

### UI Components
- [ ] Create expense submission page (/org/[orgId]/expenses/new)
- [ ] Create expense submission form with validation
- [ ] Create expense list page (/org/[orgId]/expenses)
- [ ] Create expense detail view
- [ ] Create expense edit form
- [ ] Add expense management to organization navigation
- [ ] Implement proper loading states and error handling

### Form Validation
- [ ] Implement amount validation with decimal support
- [ ] Add date picker with proper validation
- [ ] Create category selection dropdown
- [ ] Add description field with character limits
- [ ] Implement form-level validation and error display

### Integration
- [ ] Integrate expense submission with organization context
- [ ] Connect expense forms to category selection
- [ ] Ensure expense data isolation between organizations
- [ ] Add expense counts to organization dashboard

### Testing
- [ ] Write unit tests for expense router procedures
- [ ] Write integration tests for organization-scoped expense access
- [ ] Test expense submission, editing, and deletion workflows
- [ ] Test form validation and error handling
- [ ] Test expense listing and sorting functionality

## Progress Updates

### [Date] - [Name]
**Status**: Not Started
**Progress**: Task created with comprehensive breakdown
**Blockers**: Depends on TASK-001 and TASK-002 completion
**Next Steps**: Begin database schema implementation after Task 2

## Completion Checklist

- [ ] All acceptance criteria met
- [ ] Database schema properly migrated
- [ ] All API endpoints implemented and tested
- [ ] UI components created and functional
- [ ] Form validation working correctly
- [ ] Organization-scoped data isolation verified
- [ ] Error handling implemented
- [ ] Code follows project standards
- [ ] Tests written and passing
- [ ] Documentation updated

## Notes

- This is a minimal implementation without policy validation
- Expenses start with SUBMITTED status
- Users can only edit/delete their own unreviewed expenses
- Focus on clean UX for expense submission
- Consider adding expense templates for common expenses
- Plan for receipt upload integration in future tasks
- Ensure proper decimal handling for currency amounts
- Add expense analytics foundation for future features

---

**Template Version**: 1.0
**Last Updated**: October 29, 2025
