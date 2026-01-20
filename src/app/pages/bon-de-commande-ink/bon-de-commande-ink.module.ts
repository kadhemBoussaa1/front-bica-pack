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
import { BonDeCommandeInkComponent } from './bon-de-commande-ink.component';
import { BonDeCommandeInkRoutingModule } from './bon-de-commande-ink-routing.module';
import { BonDeCommandeInkDetailsComponent } from './bon-de-commande-ink-details/bon-de-commande-ink-details.component';
import { TagModule } from 'primeng/tag';
import { DividerModule } from 'primeng/divider';
import { CardModule } from 'primeng/card';
import { DropdownModule } from 'primeng/dropdown';
import { RouterModule } from '@angular/router';
import { BonDeCommandeModule } from '../bon-de-commande/bon-de-commande.module';

@NgModule({
  declarations: [
    BonDeCommandeInkComponent,
    BonDeCommandeInkDetailsComponent
  ],
  imports: [
    CommonModule,
    FormsModule,
    HttpClientModule,
    BonDeCommandeInkRoutingModule,
    RouterModule,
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
    DropdownModule,
    BonDeCommandeModule
  ],
  providers: [
    MessageService,
    ConfirmationService
  ]
})
export class BonDeCommandeInkModule { }
