import { createBrowserRouter } from 'react-router-dom';
import LoginPage from '../features/auth/LoginPage';
import ProtectedRoute from '../features/auth/ProtectedRoute';
import OrgOverviewPage from '../features/org/OrgOverviewPage';
import LandingPage from './LandingPage';

import { CustomerCreatePage } from '../features/customers/CustomerCreatePage';
import { CustomerDetailPage } from '../features/customers/CustomerDetailPage';
import { CustomerListPage } from '../features/customers/CustomerListPage';

import { TicketCreatePage } from '../features/tickets/TicketCreatePage';
import { TicketDetailPage } from '../features/tickets/TicketDetailPage';
import { TicketListPage } from '../features/tickets/TicketListPage';
import { TicketLookupAdminPage } from '../features/tickets/TicketLookupAdminPage';

import { DashboardPage } from '../features/dashboard/DashboardPage';
import { QuickReplyAdminPage } from '../features/quick-replies/QuickReplyAdminPage';
import { SupportRequestForm } from '../features/public/SupportRequestForm';
import { SlaPolicyAdminPage } from '../features/sla-policies/SlaPolicyAdminPage';

import { ApiKeyListPage } from '../features/admin/ApiKeyListPage';
import { AuditLogPage } from '../features/admin/AuditLogPage';
import { BrandingSettingsPage } from '../features/admin/BrandingSettingsPage';
import { ErpSyncPage } from '../features/admin/ErpSyncPage';
import { RoleEditPage } from '../features/admin/RoleEditPage';
import { RoleListPage } from '../features/admin/RoleListPage';
import { UserRoleAssignmentPage } from '../features/admin/UserRoleAssignmentPage';
import { WebhookListPage } from '../features/admin/WebhookListPage';

import { ArticleCategoryAdminPage } from '../features/knowledge-base/ArticleCategoryAdminPage';
import { ArticleCreatePage } from '../features/knowledge-base/ArticleCreatePage';
import { ArticleDetailPage } from '../features/knowledge-base/ArticleDetailPage';
import { ArticleListPage } from '../features/knowledge-base/ArticleListPage';

import { PortalSignUpPage } from '../features/portal/PortalSignUpPage';
import { PortalSignInPage } from '../features/portal/PortalSignInPage';
import { PortalLayout } from '../features/portal/PortalLayout';
import { MyTicketsPage } from '../features/portal/MyTicketsPage';
import { SubmitTicketPage } from '../features/portal/SubmitTicketPage';
import { PortalTicketDetailPage } from '../features/portal/PortalTicketDetailPage';
import { PortalKbListPage } from '../features/portal/PortalKbListPage';
import { PortalKbArticlePage } from '../features/portal/PortalKbArticlePage';

import { ManagementDashboardPage } from '../features/reports/ManagementDashboardPage';
import { TicketVolumeReportPage } from '../features/reports/TicketVolumeReportPage';
import { SlaPerformanceReportPage } from '../features/reports/SlaPerformanceReportPage';
import { AgentPerformanceReportPage } from '../features/reports/AgentPerformanceReportPage';
import { CsatReportPage } from '../features/reports/CsatReportPage';

export const router = createBrowserRouter([
  { path: '/login', element: <LoginPage /> },
  { path: '/support', element: <SupportRequestForm /> },
  { path: '/portal/sign-up', element: <PortalSignUpPage /> },
  { path: '/portal/sign-in', element: <PortalSignInPage /> },
  {
    path: '/portal',
    element: <PortalLayout />,
    children: [
      { path: 'tickets', element: <MyTicketsPage /> },
      { path: 'tickets/new', element: <SubmitTicketPage /> },
      { path: 'tickets/:id', element: <PortalTicketDetailPage /> },
      { path: 'kb', element: <PortalKbListPage /> },
      { path: 'kb/:id', element: <PortalKbArticlePage /> },
    ],
  },
  {
    element: <ProtectedRoute />,
    children: [
      { path: '/', element: <LandingPage /> },
      { path: '/dashboard', element: <DashboardPage /> },
      { path: '/customers', element: <CustomerListPage /> },
      { path: '/customers/new', element: <CustomerCreatePage /> },
      { path: '/customers/:id', element: <CustomerDetailPage /> },
      { path: '/tickets', element: <TicketListPage /> },
      { path: '/tickets/new', element: <TicketCreatePage /> },
      { path: '/tickets/:id', element: <TicketDetailPage /> },
      { path: '/kb', element: <ArticleListPage /> },
      { path: '/kb/new', element: <ArticleCreatePage /> },
      { path: '/kb/categories', element: <ArticleCategoryAdminPage /> },
      { path: '/kb/:id', element: <ArticleDetailPage /> },
      { path: '/reports/dashboard', element: <ManagementDashboardPage /> },
      { path: '/reports/ticket-volume', element: <TicketVolumeReportPage /> },
      { path: '/reports/sla-performance', element: <SlaPerformanceReportPage /> },
      { path: '/reports/agent-performance', element: <AgentPerformanceReportPage /> },
      { path: '/reports/csat', element: <CsatReportPage /> },
      {
        element: <ProtectedRoute requires="config:view" />,
        children: [
          { path: '/ticket-settings', element: <TicketLookupAdminPage /> },
          { path: '/quick-replies', element: <QuickReplyAdminPage /> },
          { path: '/sla-policies', element: <SlaPolicyAdminPage /> },
          { path: '/org', element: <OrgOverviewPage /> },
        ],
      },
      {
        element: <ProtectedRoute requires="roles:manage" />,
        children: [
          { path: '/admin/roles', element: <RoleListPage /> },
          { path: '/admin/roles/:id', element: <RoleEditPage /> },
          { path: '/admin/users/:id/roles', element: <UserRoleAssignmentPage /> },
        ],
      },
      {
        element: <ProtectedRoute requires="audit:view" />,
        children: [{ path: '/admin/audit-log', element: <AuditLogPage /> }],
      },
      {
        element: <ProtectedRoute requires="integrations:manage" />,
        children: [
          { path: '/admin/api-keys', element: <ApiKeyListPage /> },
          { path: '/admin/erp-sync', element: <ErpSyncPage /> },
          { path: '/admin/webhooks', element: <WebhookListPage /> },
        ],
      },
      {
        element: <ProtectedRoute requires="config:manage" />,
        children: [{ path: '/admin/branding', element: <BrandingSettingsPage /> }],
      },
    ],
  },
]);

