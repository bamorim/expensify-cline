# Task Template

## Meta Information

- **Task ID**: `TASK-002`
- **Title**: Expense Categories Management
- **Status**: `Not Started`
- **Priority**: `P1`
- **Created**: October 29, 2025
- **Updated**: October 29, 2025
- **Estimated Effort**: 6 hours
- **Actual Effort**: [Hours/Days]

## Related Documents

- **PRD**: [docs/product/prd-main.md](../product/prd-main.md) (FR3: Expense Categories)
- **Implementation Plan**: [implementation_plan.md](../../implementation_plan.md)
- **Dependencies**: TASK-001 (User & Organization Management)

## Description

Implement expense category management functionality that allows organization admins to create, edit, and delete expense categories within their organizations. Categories are organization-scoped and serve as the foundation for policy management and expense classification. This feature builds upon the organization management system established in Task 1.

## Acceptance Criteria

- [ ] Admins can create new expense categories with name and optional description
- [ ] Admins can edit existing category names and descriptions
- [ ] Admins can delete categories (with safety checks for existing expenses)
- [ ] All category operations are organization-scoped
- [ ] Category names must be unique within an organization
- [ ] Users can view available categories for expense submission
- [ ] Categories are displayed in a clean, searchable interface
- [ ] Proper error handling for duplicate names and deletion constraints
- [ ] Category management respects role-based access control

## TODOs

### Database Schema
- [ ] Add ExpenseCategory model to Prisma schema
- [ ] Create and run database migration
- [ ] Add proper indexes for organization-scoped queries
- [ ] Add unique constraint for category names within organizations

### API Development
- [ ] Create category router with CRUD operations
- [ ] Implement category.create procedure with validation
- [ ] Implement category.getById procedure
- [ ] Implement category.list procedure for organization
- [ ] Implement category.update procedure
- [ ] Implement category.delete procedure with safety checks
- [ ] Add category router to main tRPC router
- [ ] Create comprehensive tests for all category procedures

### UI Components
- [ ] Create category management page (/org/[orgId]/categories)
- [ ] Create category creation form with validation
- [ ] Create category editing form
- [ ] Create category list with search and filter
- [ ] Create category deletion confirmation dialog
- [ ] Add category selection component for expense forms
- [ ] Implement proper loading states and error handling

### Integration
- [ ] Integrate category management with organization context
- [ ] Add category management to organization dashboard navigation
- [ ] Ensure category data isolation between organizations
- [ ] Add category selection to expense submission preparation

### Testing
- [ ] Write unit tests for category router procedures
- [ ] Write integration tests for organization-scoped category access
- [ ] Test category creation, editing, and deletion workflows
- [ ] Test role-based access control for category operations
- [ ] Test category uniqueness constraints within organizations

## Progress Updates

### October 29, 2025 - Cline
**Status**: In Progress
**Progress**: Completed database schema, API layer, and comprehensive tests. All 15 tests passing.
**Blockers**: None
**Next Steps**: Begin UI component implementation

## Completion Checklist

- [ ] All acceptance criteria met
- [ ] Database schema properly migrated
- [ ] All API endpoints implemented and tested
- [ ] UI components created and functional
- [ ] Organization-scoped data isolation verified
- [ ] Role-based access control working
- [ ] Error handling implemented
- [ ] Code follows project standards
- [ ] Tests written and passing
- [ ] Documentation updated

## Notes

- Categories are organization-scoped, not user-scoped
- Consider soft deletion for categories with existing expenses
- Plan for category usage analytics in future features
- Ensure category names are case-insensitive unique
- Add proper validation for category name length and characters
- Consider category ordering/sorting for better UX

---

**Template Version**: 1.0
**Last Updated**: October 29, 2025
