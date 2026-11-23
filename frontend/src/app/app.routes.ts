import { Routes } from '@angular/router';
import { LoginComponent } from './features/auth/login/login.component';
import { MainLayoutComponent } from './layout/main-layout/main-layout.component';
import { DashboardComponent } from './features/dashboard/dashboard.component';
import { BranchesComponent } from './features/branches/branches.component';
import { ModulesComponent } from './features/modules/modules.component';
import { CustomersComponent } from './features/crm/customers/customers.component';
import { LeadsComponent } from './features/crm/leads/leads.component';
import { OpportunitiesComponent } from './features/crm/opportunities/opportunities.component';
import { ActivitiesComponent } from './features/crm/activities/activities.component';
import { QuotesComponent } from './features/crm/quotes/quotes.component';
import { InvoicesComponent } from './features/fiscal/invoices/invoices.component';
import { ProductsComponent } from './features/inventory/products/products.component';
import { WhatsAppComponent } from './features/comms/whatsapp/whatsapp.component';
import { AiChatComponent } from './features/ai/ai-chat/ai-chat.component';
import { PosTerminalComponent } from './features/pos/terminal/pos-terminal.component';
import { AppointmentsComponent } from './features/appointments/appointments.component';
import { RestaurantComponent } from './features/restaurant/restaurant.component';
import { WorkshopComponent } from './features/workshop/workshop.component';
import { ClinicComponent } from './features/clinic/clinic.component';
import { PurchasesComponent } from './features/purchases/purchases.component';
import { FinanceComponent } from './features/finance/finance.component';
import { HRComponent } from './features/hr/hr.component';
import { IntegrationHubComponent } from './features/integrations/integration-hub.component';
import { BrandingComponent } from './features/branding/branding.component';
import { TemplateManagerComponent } from './features/templates/template-manager.component';
import { WidgetManagerComponent } from './features/widgets/widget-manager.component';
import { authGuard } from './core/guards/auth.guard';
import { guestGuard } from './core/guards/guest.guard';
import { rootGuard } from './core/guards/root.guard';

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    canActivate: [rootGuard],
    loadComponent: () => import('./features/landing/landing.component').then(m => m.LandingComponent),
  },
  {
    path: 'landing',
    loadComponent: () => import('./features/landing/landing.component').then(m => m.LandingComponent),
  },
  { path: 'login', component: LoginComponent, canActivate: [guestGuard] },
  {
    path: '',
    component: MainLayoutComponent,
    canActivate: [authGuard],
    children: [
      { path: 'dashboard', component: DashboardComponent },
      { path: 'branches', component: BranchesComponent },
      { path: 'modules', component: ModulesComponent },
      { path: 'branding', component: BrandingComponent },
      { path: 'templates', component: TemplateManagerComponent },
      { path: 'widgets', component: WidgetManagerComponent },
      { path: 'crm/customers', component: CustomersComponent },
      { path: 'crm/leads', component: LeadsComponent },
      { path: 'crm/opportunities', component: OpportunitiesComponent },
      { path: 'crm/activities', component: ActivitiesComponent },
      { path: 'crm/quotes', component: QuotesComponent },
      { path: 'fiscal/invoices', component: InvoicesComponent },
      { path: 'inventory/products', component: ProductsComponent },
      { path: 'comms/whatsapp', component: WhatsAppComponent },
      { path: 'ai/agent', component: AiChatComponent },
      { path: 'pos/terminal', component: PosTerminalComponent },
      { path: 'appointments', component: AppointmentsComponent },
      { path: 'restaurant', component: RestaurantComponent },
      { path: 'workshop', component: WorkshopComponent },
      { path: 'clinic', component: ClinicComponent },
      { path: 'purchases', component: PurchasesComponent },
      { path: 'finance', component: FinanceComponent },
      { path: 'hr', component: HRComponent },
      { path: 'integrations', component: IntegrationHubComponent },
    ],
  },
  { path: '**', redirectTo: '' },
];
