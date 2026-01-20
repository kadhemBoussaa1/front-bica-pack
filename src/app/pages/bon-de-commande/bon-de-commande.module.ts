import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClientModule } from '@angular/common/http';

// PrimeNG Modules
import { TableModule } from 'primeng/table';
import { ToastModule } from 'primeng/toast';
import { ToolbarModule } from 'primeng/toolbar';
import { ButtonModule } from 'primeng/button';
import { RippleModule } from 'primeng/ripple';
import { InputTextModule } from 'primeng/inputtext';
import { InputTextareaModule } from 'primeng/inputtextarea';
import { InputNumberModule } from 'primeng/inputnumber';
import { DialogModule } from 'primeng/dialog';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { CalendarModule } from 'primeng/calendar';
import { TooltipModule } from 'primeng/tooltip';

// Services
import { MessageService } from 'primeng/api';
import { ConfirmationService } from 'primeng/api';

// Component & Routing
import { BonDeCommandeComponent } from './bon-de-commande.component';
import { BonDeCommandeRoutingModule } from './bon-de-commande-routing.module';
import { BonDeCommandeDetailsComponent } from './bon-de-commande-details/bon-de-commande-details.component';
import { TagModule } from 'primeng/tag';
import { DividerModule } from 'primeng/divider';
import { CardModule } from 'primeng/card';
import { DropdownModule } from 'primeng/dropdown';
import { SafeUrlPipe } from 'src/app/utils/safe-url.pipe';

@NgModule({
  declarations: [
    BonDeCommandeComponent,
    BonDeCommandeDetailsComponent,
    SafeUrlPipe
  ],
  imports: [
    CommonModule,
    FormsModule,
    HttpClientModule,
    BonDeCommandeRoutingModule,
    TableModule,
    ToastModule,
    ToolbarModule,
    ButtonModule,
    RippleModule,
    InputTextModule,
    InputTextareaModule,
    InputNumberModule,
    DialogModule,
    ConfirmDialogModule,
    CalendarModule,
    TooltipModule,
    TagModule,
    DividerModule,
    CardModule,
    DropdownModule
  ],
  exports: [
    SafeUrlPipe
  ],
    providers: [
    MessageService,
    ConfirmationService
  ]
})
export class BonDeCommandeModule { }